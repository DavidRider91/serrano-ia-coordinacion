'use strict';
const {setTimeout:sleep}=require('node:timers/promises');
const {uuid}=require('./codex-nipogi-binding.cjs');
const valid=s=>typeof s==='string'&&uuid.test(s);
function ownedSession(c,id,cwd){if(!valid(id)||typeof cwd!=='string')throw Error('local binding required');
 let loaded=false;
 function pin(threadId){if(threadId!==id)throw Error('hilo fuera de alcance');}
 const read=()=>c.rpc('thread/read',{threadId:id,includeTurns:true},30000);
 async function prepare({threadId}){
  pin(threadId);if(loaded)return;
  const x=await c.rpc('thread/resume',{threadId:id,cwd,excludeTurns:true,approvalPolicy:'never',sandbox:'read-only'},120000);
  if(x.thread?.id!==id)throw Error('no se abrio el hilo dedicado');loaded=true;
 }
 return {prepare,
 async findByMarker({threadId,marker}){pin(threadId);if(!/^\[Serrano IA [a-f0-9]{32}\]$/.test(marker))throw Error('marca invalida');const r=await read();return (r.thread?.turns??[]).filter(t=>t.items?.some(i=>i.type==='userMessage'&&i.content?.some(k=>k.type==='text'&&k.text?.startsWith(marker+'\n')))).map(t=>t.id);},
 async begin({threadId,input}){pin(threadId);if(!loaded||!input||!input.startsWith('[Serrano IA ')||Buffer.byteLength(input)>8200)throw Error('entrada de la cola invalida');const r=await c.rpc('turn/start',{threadId:id,cwd,approvalPolicy:'never',sandboxPolicy:{type:'readOnly',networkAccess:false},input:[{type:'text',text:input,text_elements:[]}]},40000);
 if(!valid(r.turn?.id))throw Error('acuse invalido');return {threadId:id,turnId:r.turn.id};},
 async interrupt({threadId,turnId}){pin(threadId);if(!loaded||!valid(turnId))throw Error('turno invalido');await c.rpc('turn/interrupt',{threadId:id,turnId},8000);},
 async result({threadId,turnId,onProgress}){pin(threadId);if(!valid(turnId))throw Error('turno invalido');const finish=Date.now()+180000;
 while(Date.now()<finish){const r=await read();const t=r.thread?.turns?.find(x=>x.id===turnId);
 if(t?.status==='completed'){const a=t.items?.filter(x=>x.type==='agentMessage'&&x.phase==='final_answer').at(-1)??t.items?.filter(x=>x.type==='agentMessage').at(-1);if(!a?.text)return {threadId:id,turnId,status:'failed',reason:'no_answer'};return {threadId:id,turnId,status:'completed',text:a.text};}
 if(t?.status==='failed')return {threadId:id,turnId,status:'failed',reason:'codex_failed'};
 if(t?.status==='interrupted')return {threadId:id,turnId,status:'cancelled',reason:'interrupted'};
 if(typeof onProgress==='function')await onProgress();await sleep(1200);}
 throw Error('el turno no termino a tiempo');},
 async health(){
  if(!loaded)return false;
  // This app-server belongs to the dedicated worker and loads only its bound session.
  // Never publish health from a previous check or from a different thread.
  const r=await c.rpc('thread/loaded/list',{},8000);
  return Array.isArray(r?.data)&&r.data.includes(id);
 },
 close(){/* el dueño del proceso lo cierra al apagar el servicio */}};
}
module.exports={ownedSession};