'use strict';
const path=require('node:path');
const crypto=require('node:crypto');
const {openSpool}=require('./codex-spool.cjs');
const {createWorkerServer}=require('./codex-worker-http.cjs');
const {openFile}=require('./codex-enroll.cjs');
const IP='192.0.2.10',PEER='192.0.2.10',PORT=12786,THREAD='00000000-0000-4000-8000-000000000001',PROMPT='SIA-IPAD-CODEX-PILOT-01';
const ID=crypto.createHash('sha256').update('serrano/test/pilot-01').digest('hex').slice(0,32);
function serve(){
 const secrets=openFile(path.join(__dirname,'pilot-enrollment-v2','server-secrets.dpapi'));
 if(secrets.length!==64)throw Error('invalid local enrollment');
 const key=Buffer.from(secrets.subarray(32)), token=secrets.subarray(0,32).toString('hex');
 secrets.fill(0);
 const s=openSpool(path.join(__dirname,'pilot-enrollment-v2','queue'),key);
 if(s.get(ID))throw Error('pilot already exists: inspect or reconcile; do not resend');
 const server=createWorkerServer({spool:s,workerToken:token,peer:PEER,hostHeader:IP+':'+PORT,threadId:THREAD});
 let interval, timer, ended=false;
 function stop(code,line){
  if(ended)return;ended=true;clearTimeout(timer);clearInterval(interval);process.exitCode=code;
  console.log(line);server.close();server.closeAllConnections();key.fill(0);
 }
 server.once('error',()=>stop(1,'PILOT_LISTENER_ERROR'));
 process.once('SIGINT',()=>stop(2,'PILOT_INTERRUPTED'));
 server.listen({port:PORT,host:IP,exclusive:true},()=>{
  try{s.put(ID,PROMPT);}catch{stop(1,'PILOT_QUEUE_ERROR');return;}
  console.log('PILOT_READY');
  timer=setTimeout(()=>stop(2,'PILOT_TIMEOUT'),240000);
  interval=setInterval(()=>{
   let r;try{r=s.get(ID);}catch{stop(1,'PILOT_READ_ERROR');return;}
   if(r?.state==='uncertain')stop(2,'PILOT_RECONCILIATION_REQUIRED');
   if(r?.state==='done'){
    const ok=typeof r.turnId==='string'&&[PROMPT,PROMPT+'.'].includes(r.value);
    if(ok)console.log('PILOT_VERIFIED_TURN='+r.turnId);
    stop(ok?0:2,ok?'PILOT_COMPLETE':'PILOT_RESULT_MISMATCH');
   }
  },300);
 });
}
if(require.main===module){
 if(process.argv[2]==='--check'){
  const b=openFile(path.join(__dirname,'pilot-enrollment-v2','server-secrets.dpapi'));
  try{if(b.length!==64)throw Error('invalid local enrollment');console.log('PILOT_SERVER_CREDENTIAL_OK');}
  finally{b.fill(0);}
  process.exit(0);
 }
 if(process.argv[2]!=='--serve-synthetic')throw Error('explicit one-shot pilot activation required');
 serve();
}
