'use strict';
const {setTimeout:sleep}=require('node:timers/promises');
const ids=x=>typeof x==='string'&&/^[0-9a-f]{32}$/.test(x);
const tids=x=>typeof x==='string'&&/^[A-Za-z0-9_-]{1,128}$/.test(x);
function makeDirectRunner({threadId,request,openSession,journal,pause=sleep,trace=()=>{},supportsProgress=()=>false,groupOnly=false,groupGate=null}){
 if(!tids(threadId)||typeof openSession!=='function'||typeof request!=='function')throw Error('invalid connector');
 if(groupOnly&&(typeof groupGate?.consume!=='function'||typeof groupGate?.discard!=='function'))throw Error('Permiso del grupo requerido');
 let running=false;
 const api=(op,p)=>request(op,{...p,threadId});
 const repeat=async(op,p)=>{for(let i=0;;i++){try{return await api(op,p);}catch(e){if(i===2)throw e;await pause(300*(i+1));}}};
 return async()=>{
  if(running)return {state:'busy'};
  running=true;
  let session;
  try{
   const progressSupported=supportsProgress()===true;
   const {job}=await api('claim',{supportsCancellation:progressSupported});
   if(!job)return {state:'idle'};
   if(job.threadId!==threadId||!ids(job.id)||!ids(job.lease)||typeof job.prompt!=='string'||!job.prompt.trim()||Buffer.byteLength(job.prompt)>7900)return {state:'invalid_claim'};
   const {id,lease}=job, keys={id,lease};
   let turnId;
   try{
    let j=journal.load(id);if(job.recover&&!j)throw Error("claimed job has no local intent");
    if(job.knownTurnId&&(!tids(job.knownTurnId)||j?.state!=='ack'||j.turnId!==job.knownTurnId))throw Error('stored acknowledgment does not match');
    if(j&&j.threadId!==threadId)throw Error('journal target mismatch');
    session=openSession();
    const marker='[Serrano IA '+id+']';
    if(j?.state==='ack')turnId=j.turnId;
    else if(j?.state==='intent'){
     trace('reconcile');
     const turns=await session.findByMarker({threadId,marker});
     if(!Array.isArray(turns)||turns.length!==1||!tids(turns[0]))throw Error('original turn not identified uniquely');
     turnId=journal.ack(id,threadId,turns[0]).turnId;
    } else {
     await session.prepare({threadId});
     if(progressSupported){
      const gate=await repeat('progress',{...keys,turnId:null});
      if(gate?.state!=='claimed')throw Error('claim no longer valid');
      if(gate.cancelRequested){
       await repeat('finish',{...keys,turnId:null,status:'cancelled',reason:'before_dispatch'});
       return {state:'cancelled',id};
      }
     }
     journal.intent(id,threadId);
     trace('dispatch_intent');
     if(groupOnly&&!groupGate.consume({jobId:id,payload:job.prompt,workerThreadId:threadId})){
      await api('revoke-group-before-dispatch',keys);
      return {state:'cancelled',id};
     }
     const a=await session.begin({threadId,input:marker+'\n'+job.prompt});
     if(a?.threadId!==threadId||!tids(a.turnId))throw Error('unverified turn acknowledgment');
     turnId=journal.ack(id,threadId,a.turnId).turnId;
    }
    await repeat('receipt',{...keys,turnId});
    let interrupted=false;
    const onProgress=async()=>{
     if(interrupted||!progressSupported)return;
     const progress=await api('progress',{...keys,turnId}).catch(()=>null);
     if(progress?.state==='claimed'&&progress.cancelRequested){
      try{await session.interrupt({threadId,turnId});interrupted=true;}catch{}
     }
    };
    const res=await session.result({threadId,turnId,...(progressSupported?{onProgress}:{})});
    if(res?.threadId!==threadId||res.turnId!==turnId)throw Error('unverified result');
    if(progressSupported&&(['failed','cancelled'].includes(res.status)||res.status==='completed'&&typeof res.text==='string'&&Buffer.byteLength(res.text)>20000)){
     const reason=res.status==='completed'?'result_too_large':res.reason;
     const status=res.status==='cancelled'?'cancelled':'failed';
     await repeat('finish',{...keys,turnId,status,reason});
     return {state:status,id,turnId};
    }
    if(res?.threadId!==threadId||res.turnId!==turnId||res.status!=='completed'||typeof res.text!=='string'||!res.text.trim()||Buffer.byteLength(res.text)>20000)throw Error('unverified result');
    await repeat('complete',{...keys,turnId,status:'completed',result:res.text});
    return {state:'done',id,turnId};
   } catch {
    if(groupOnly)groupGate.discard(id);
    try{await repeat('uncertain',keys);}catch{}
    return {state:'needs_reconciliation',id,...(turnId?{turnId}:{})};
   }
  } finally {try{await session?.close?.();}finally{running=false;}}
 };
}
module.exports={makeDirectRunner};

