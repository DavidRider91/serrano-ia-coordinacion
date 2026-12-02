'use strict';
const http=require('node:http');
const {setTimeout:sleep}=require('node:timers/promises');
const idOK=s=>typeof s==='string'&&/^[a-f0-9]{32}$/.test(s);
const turnOK=s=>typeof s==='string'&&/^[A-Za-z0-9_-]{1,128}$/.test(s);
function makeHttpTransport({host,port,token,expectedHost=host+':'+port}){
 if(!host||!Number.isInteger(port)||port<1024||port>65535||!/^[0-9a-f]{64}$/.test(token))throw Error('invalid worker configuration');
 return (op,data)=>new Promise((resolve,reject)=>{
  if(!['claim','receipt','complete','uncertain','heartbeat','progress','finish'].includes(op))return reject(Error('invalid worker operation'));
  const payload=Buffer.from(JSON.stringify(data));
  const q=http.request({hostname:host,port,path:'/v1/'+op,method:'POST',headers:{host:expectedHost,authorization:'Bearer '+token,'content-type':'application/json','content-length':payload.length}},r=>{
   let size=0;const chunks=[];
   r.on('data',chunk=>{size+=chunk.length;if(size>24576){q.destroy(Error('response too large'));return;}chunks.push(chunk);});
   r.on('aborted',()=>reject(Error('response aborted')));
   r.on('end',()=>{try{if(r.statusCode!==200)throw Object.assign(Error('worker API rejected request'),{status:r.statusCode});resolve(JSON.parse(Buffer.concat(chunks)));}catch(e){reject(e);}});
  });
  const timer=setTimeout(()=>q.destroy(Error('worker request timed out')),6500);
  q.on('close',()=>clearTimeout(timer));q.on('error',reject);q.end(payload);
 });
}
function makeWorker({threadId,request,codex,pause=sleep}){
 if(!turnOK(threadId)||typeof request!=='function'||typeof codex?.begin!=='function'||typeof codex?.result!=='function')throw Error('invalid worker dependencies');
 let busy=false;
 const call=(op,data)=>request(op,{...data,threadId});
 const retryExact=async(op,data)=>{
  for(let i=0;;i++){try{return await call(op,data);}catch(e){if(i===2)throw e;await pause(300*(i+1));}}
 };
 return async function one(){
  if(busy)return {state:'busy'};
  busy=true;
  try {
   const {job}=await call('claim',{});
   if(!job)return {state:'idle'};
   if(job.threadId!==threadId||!idOK(job.id)||!idOK(job.lease)||typeof job.prompt!=='string'||!job.prompt.trim()||Buffer.byteLength(job.prompt)>8192)return {state:'invalid_claim'};
   const keys={id:job.id,lease:job.lease};
   try {
    const ack=await codex.begin({threadId,prompt:job.prompt});
    if(ack?.threadId!==threadId||!turnOK(ack.turnId))throw Error('unverified acknowledgment');
    await retryExact('receipt',{...keys,turnId:ack.turnId});
    const result=await codex.result({threadId,turnId:ack.turnId});
    if(result?.threadId!==threadId||result.turnId!==ack.turnId||result.status!=='completed'||typeof result.text!=='string'||!result.text.trim()||Buffer.byteLength(result.text)>20000)throw Error('unverified result');
    await retryExact('complete',{...keys,turnId:ack.turnId,status:'completed',result:result.text});
    return {state:'done',id:job.id};
   }catch{
    try{await retryExact('uncertain',keys);}catch{}
    return {state:'needs_reconciliation',id:job.id};
   }
  }finally{busy=false;}
 };
}
module.exports={makeHttpTransport,makeWorker};