'use strict';
function classifyRpc(message){
 const s=typeof message==='string'?message:'';
 if(/(?:mcp|plugins?|catalog).{0,110}(?:timed? ?out|timeout)|(?:timed? ?out|timeout).{0,110}(?:mcp|plugins?|catalog)/i.test(s))return 'PLUGIN_TIMEOUT';
 if(/(?:active writer|lock (?:held|already)|writer already|currently has an active turn)/i.test(s))return 'WRITER_BUSY';
 return '';
}
function classify(stage,error){
 const m=typeof error?.message==='string'?error.message:'';
 const explicit=error?.diagnostic;
 let code='UNCLASSIFIED';
 const rpc=/^(?:initialize|thread\/resume|thread\/read|thread\/loaded\/list) RPC (-?[0-9]+)$/.exec(m);
 if(['PLUGIN_TIMEOUT','WRITER_BUSY'].includes(explicit))code=explicit;
 else if(rpc)code='RPC_'+rpc[1];
 else if(/^(?:initialize|thread\/resume|thread\/read|thread\/loaded\/list) timeout$/.test(m))code='RPC_TIMEOUT';
 else if(stage==='heartbeat'&&Number.isInteger(error?.status))code='HTTP_'+error.status;
  else if(stage==='heartbeat'&&m==='worker request timed out')code='TCP_TIMEOUT';
 else if(stage==='heartbeat'&&['ECONNRESET','ETIMEDOUT','ECONNREFUSED','EHOSTUNREACH','ENETUNREACH','EPIPE','EACCES'].includes(error?.code))code='TCP_'+error.code;
 else if(m==='Codex IPC cerrada')code='IPC_CLOSED';
 return code;
}
function makeReporter(enabled,write=console.error,now=()=>new Date().toISOString()){
 const last=new Map();
 return (stage,error)=>{
  if(!enabled||!['initialize','resume','local-health','heartbeat','resume-pending'].includes(stage))return;
  const code=stage==='resume-pending'?'PENDING':classify(stage,error);
  const old=last.get(stage), stamp=now();
  if(old&&old.code===code&&Date.parse(stamp)-Date.parse(old.stamp)<30000)return;
  last.set(stage,{code,stamp});
  write(stamp,'CODEX_BRIDGE',stage,code);
 };
}
module.exports={classifyRpc,classify,makeReporter};