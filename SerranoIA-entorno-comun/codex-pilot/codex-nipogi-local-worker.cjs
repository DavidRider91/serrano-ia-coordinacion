'use strict';
const fs=require('node:fs'),path=require('node:path'),{setTimeout:sleep}=require('node:timers/promises');
const {connect,auth}=require('./codex-nipogi-binding.cjs'),{ownedSession}=require('./codex-nipogi-session.cjs');
const {openJournal}=require('./codex-nipogi-direct-journal.cjs'),{makeDirectRunner}=require('./codex-nipogi-direct-runner.cjs');
const {makeHttpTransport}=require('./codex-nipogi-transport.cjs'),{makeHealthSupervisor}=require('./codex-nipogi-health.cjs');
const {makeReporter}=require('./codex-nipogi-diagnostics.cjs');
function startLocalWorker({binding,token,port,folder,connectSession=connect,report=makeReporter(process.env.SERRANO_CODEX_DIAGNOSTICS==='1')}){
 const request=makeHttpTransport({host:'127.0.0.1',port,token});
 const {threadId}=binding,cwd=path.join(folder,'nipogi-codex-workspace');
 fs.mkdirSync(cwd,{recursive:true});
 const journal=openJournal(path.join(folder,'direct-journal-nipogi-v1'));
 let stopped=false,c,interval;
 const log=(e)=>{if(process.env.SERRANO_CODEX_DIAGNOSTICS==='1')console.error('CODEX_NIPOGI_SETUP_RETRY');};
 async function run(){
  let backoff=1000;
  while(!stopped){
   let probing;
   try{
    c=connectSession(binding.exe,cwd);
    await c.init();await auth(c);
    const session=ownedSession(c,threadId,cwd);
    const waiting=setTimeout(()=>report('resume-pending'),15000);
    try{await session.prepare({threadId});}catch(e){report('resume',e);throw e;}finally{clearTimeout(waiting);}
    const health=makeHealthSupervisor({checkSession:()=>session.health(),heartbeat:()=>request('heartbeat',{threadId}),report});
    await health.probe();
    interval=setInterval(()=>{if(!stopped&&!probing&&!health.needsRestart())probing=health.probe().catch(log).finally(()=>{probing=null;});},4000);
    const tick=makeDirectRunner({threadId,request,openSession:()=>session,journal,supportsProgress:health.supportsV2});
    backoff=1000;
    while(!stopped&&!health.needsRestart()){
     try{if(health.canClaim()&&health.supportsV2())await tick();await sleep(1500);}catch{await sleep(5000);}
    }
   }catch(e){if(!stopped)log(e);}
   finally{clearInterval(interval);c?.stop();if(probing)await probing;c=null;}
   if(!stopped){await sleep(backoff);backoff=Math.min(backoff*2,30000);}
  }
 }
 const done=run();return {done,stop(){stopped=true;clearInterval(interval);c?.stop();}};
}
module.exports={startLocalWorker};