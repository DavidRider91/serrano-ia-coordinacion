'use strict';
const {randomBytes}=require('node:crypto');
const {makeCodexGroupGate}=require('./codex-permiso-sala.cjs');
const id48=/^[0-9a-f]{48}$/;
const turn=/^[A-Za-z0-9_-]{1,128}$/;

// Cola efímera independiente de la del botón individual. El único consumidor
// debe ejecutarse en el trabajador local, entre turnos del botón individual.
function makeCodexSalaLane({threadId,makeRunner,openSession,journal,ready=()=>false}={}) {
 if(typeof makeRunner!=='function'||typeof openSession!=='function'||typeof ready!=='function')
  throw new TypeError('Trabajador local no disponible');
 const groupGate=makeCodexGroupGate({threadId,max:1});
 let task=null, busy=false, closed=false;
 function seal(job,value){
  if(job.closed)return;
  job.closed=true;groupGate.discard(job.id);
  job.signal.removeEventListener('abort',job.abort);
  job.resolve(value);
 }
 const no=id=>({id,destination:'codex',state:'not_sent'});
 async function request(op,{id,lease,threadId:thread,...rest}={}){
  const job=task;
  if(thread!==threadId)throw Error('Sesión incorrecta');
  if(op==='claim'){
   if(!job||job.closed||job.state!=='queued')return {job:null};
   job.state='claimed';
   return {job:{id:job.id,lease:job.lease,threadId,prompt:job.payload,recover:false}};
  }
  if(!job||job.id!==id||job.lease!==lease)throw Error('Trabajo incorrecto');
  if(op==='progress')return {state:job.state,cancelRequested:job.signal.aborted};
  if(op==='revoke-group-before-dispatch'||op==='finish'||op==='uncertain'){
   seal(job,job.started?null:no(job.outerId));return {};
  }
  if(op==='receipt'){
   if(!job.started||!turn.test(rest.turnId||''))throw Error('Recibo no verificable');
   if(job.turnId&&job.turnId!==rest.turnId)throw Error('Recibo distinto');
   job.turnId=rest.turnId;return {};
  }
  if(op==='complete'){
   if(!job.started||!job.turnId||rest.turnId!==job.turnId||rest.status!=='completed'||
      typeof rest.result!=='string'||!rest.result.trim()||Buffer.byteLength(rest.result,'utf8')>12000)
    throw Error('Resultado no verificable');
   seal(job,{id:job.outerId,destination:'codex',state:'delivered',text:rest.result});return {};
  }
  throw Error('Operación no admitida');
 }
 const run=makeRunner({threadId,request,openSession,journal,groupOnly:true,groupGate,supportsProgress:()=>true});
 async function tick(){
  if(!task||busy||closed)return false;
  const job=task;
  if(job.closed){task=null;return false;}
  busy=true;
  try { await run(); }
  catch { seal(job,job.started?null:no(job.outerId)); }
  finally { if(!job.closed)seal(job,job.started?null:no(job.outerId)); task=null;busy=false; }
  return true;
 }
 function send({id,text,signal,canStart,markStarted}={}){
  if(typeof id!=='string'||!id48.test(id)||!signal||typeof canStart!=='function'||typeof markStarted!=='function')
   return Promise.resolve(null);
  const allowed=()=>{try{return !closed&&!signal.aborted&&canStart()===true&&ready()===true;}catch{return false;}};
  if(task||busy||!allowed())return Promise.resolve(no(id));
  return new Promise(resolve=>{
   const job={id:randomBytes(16).toString('hex'),lease:randomBytes(16).toString('hex'),outerId:id,
      payload:JSON.stringify({message:text}),signal,state:'queued',resolve};
   const delivery={id,destination:'codex',signal,claim(value){
    if(value!==text||!allowed())return false;
    markStarted();job.started=true;return true;
   }};
   if(!groupGate.register({jobId:job.id,rawText:text,delivery})){resolve(no(id));return;}
   job.abort=()=>{if(!job.started)seal(job,no(id));};
   signal.addEventListener('abort',job.abort,{once:true});
   task=job;
  });
 }
 return Object.freeze({destination:Object.freeze({label:'Codex',send}),tick,close(){
  closed=true;if(task)seal(task,task.started?null:no(task.outerId));
 }});
}
module.exports={makeCodexSalaLane};
