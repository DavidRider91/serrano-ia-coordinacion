'use strict';
const {randomBytes}=require('node:crypto');
const HOUR=3600000, TTL=300000, MAX=32;
const validText=text=>typeof text==='string'&&text.trim()&&Buffer.byteLength(text,'utf8')<=4000&&!/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f\u202a-\u202e\u2066-\u2069]/.test(text);
function createExternalSends({destinations, hourlyLimit, audit, journal, now=Date.now, timeoutMs=8000}={}){
 if(!destinations||!Number.isSafeInteger(hourlyLimit)||hourlyLimit<1||hourlyLimit>100||(journal ? (!Array.isArray(journal.entries)||typeof journal.append!=='function') : typeof audit!=='function')
   ||!Number.isSafeInteger(timeoutMs)||timeoutMs<1||timeoutMs>60000)throw Error('Configuración de envíos incompleta.');
 const allowed=new Map(Object.entries(destinations));
 if(allowed.size>8||[...allowed].some(([key,d])=>!/^[a-z0-9-]{1,48}$/.test(key)||typeof d?.label!=='string'||!d.label.trim()||typeof d.send!=='function'))throw Error('Destinos incorrectos.');
 for(const [key,d] of allowed)allowed.set(key,Object.freeze({label:d.label,send:d.send}));
 const drafts=new Map(), reports=new Map(), queue=[], times=[];
 let enabled=false, busy=false, scheduled=false, auditFailure=false, current=null;
 let locked=false;
 const usedPermits=new Set();
 let activePermit=null;
 function record(entry){if(journal)journal.append(entry);else audit(entry);}
 if(journal){
  const time=now();
  for(const entry of journal.entries){
   if(entry.control){usedPermits.add(entry.permit||'legacy-v1');continue;}
   const at=Date.parse(entry.time);
   if(entry.result==='despachando'&&at>time-HOUR)times.push(at);
   if(at>time-HOUR)reports.set(entry.id,{owner:entry.requester,result:entry.result==='despachando'?'sin_confirmar':entry.result==='en_cola'?'cancelado':entry.result,expiresAt:at+HOUR});
  }
  times.sort((a,b)=>a-b);
 }
 function emit(item,result,answer){
  try{
   record({id:item.id,time:new Date(now()).toISOString(),requester:item.requester,approver:item.approver,
     destination:item.destination,reason:item.reason,result});
   if(reports.size>=1024&&!reports.has(item.id))reports.delete(reports.keys().next().value);
   // La respuesta solo la ve quien aprobó el envío; nunca pasa al registro de auditoría.
   reports.set(item.id,{owner:item.requester,result,...(typeof answer==='string'?{answer}:{}),expiresAt:now()+HOUR});
   return true;
  }catch{
   auditFailure=true;
   if(enabled)stop(false);
   return false;
  }
 }
 function stop(persist){
  enabled=false; drafts.clear();
  if(current&&!current.started)current.ctl.abort();
  const cancelled=queue.splice(0);
  if(journal&&persist){locked=true;try{record({control:'cut',permit:activePermit||'legacy-v1',time:new Date(now()).toISOString()});}catch{auditFailure=true;}}
  for(const item of cancelled)emit(item,'cancelado');
  if(persist&&auditFailure)throw Error('Envíos detenidos; registro no disponible.');
 }
 function setEnabled(on,permit='legacy-v1'){
  if(on===false){stop(true);return;}
  if(on!==true||auditFailure||locked||(journal&&(!/^(legacy-v1|[a-f0-9]{48})$/.test(permit)||usedPermits.has(permit))))throw Error('Envíos desactivados.');
  if(enabled)return;
  // La habilitación dura solo esta ejecución. Si el proceso cae o no puede
  // grabar el corte, la marca previa igualmente impide reabrir al reiniciar.
  if(journal){try{record({control:'armed',permit,time:new Date(now()).toISOString()});activePermit=permit;}catch{auditFailure=true;throw Error('Registro no disponible.');}}
  enabled=true;
 }
 function trim(time){
  for(const [id,d] of drafts)if(d.expiresAt<=time)drafts.delete(id);
  for(const [id,r] of reports)if(r.expiresAt<=time)reports.delete(id);
  while(times.length&&times[0]<=time-HOUR)times.shift();
 }
 function previewSet({text,destinationKeys,requester}){
  const time=now(); trim(time);
  if(!enabled||!validText(text)||typeof requester!=='string'||!requester||
   !Array.isArray(destinationKeys)||destinationKeys.length<1||destinationKeys.length>3||
   new Set(destinationKeys).size!==destinationKeys.length||destinationKeys.some(key=>!allowed.has(key)))
   throw Error('Vista previa no disponible.');
  const previous=[...drafts].filter(([,d])=>d.requester===requester);
  if(drafts.size-previous.length+destinationKeys.length>MAX)throw Error('Vista previa no disponible.');
  const prepared=destinationKeys.map(destination=>({id:randomBytes(24).toString('hex'),text,destination,requester,expiresAt:time+TTL}));
  for(const [id] of previous)drafts.delete(id);
  for(const d of prepared)drafts.set(d.id,d);
  return prepared.map(d=>({id:d.id,text:d.text,destination:d.destination,label:allowed.get(d.destination).label}));
 }
 function preview({text,destination,requester}){
  return previewSet({text,destinationKeys:[destination],requester})[0];
 }
 function confirm({id,approver,reason}){
  const time=now(); trim(time);
  const draft=drafts.get(id);
  if(!enabled||!draft||draft.requester!==approver||typeof reason!=='string'||!reason.trim()
    ||reason.length>120||/[\u0000-\u001f\u007f]/.test(reason)||queue.length>=MAX||times.length+queue.length>=hourlyLimit)throw Error('No autorizado o límite alcanzado.');
  drafts.delete(id);
  const item={...draft,approver,reason:reason.trim()};
  if(!emit(item,'en_cola'))throw Error('Registro no disponible.');
  queue.push(item);
  if(!scheduled&&!busy){scheduled=true;setImmediate(dispatch);}
  return id;
 }
 async function dispatch(){
  scheduled=false;
  if(busy||!enabled||!queue.length)return;
  const item=queue.shift(),time=now();trim(time);
  if(item.expiresAt<=time||times.length>=hourlyLimit){emit(item,'no_enviado');}
  else if(emit(item,'despachando')){
   times.push(time);
   busy=true;
   const ctl=new AbortController(), flight={ctl,started:false};
   current=flight;
   const canStart=()=>enabled&&!auditFailure&&!ctl.signal.aborted&&now()<item.expiresAt;
   const markStarted=()=>{flight.started=true;};
   let timer,result='sin_confirmar',answer;
   try{
    const reply=await Promise.race([
     allowed.get(item.destination).send({id:item.id,text:item.text,signal:ctl.signal,canStart,markStarted}),
     new Promise(resolve=>{timer=setTimeout(()=>{ctl.abort();resolve(null);},timeoutMs);})
    ]);
    if(reply?.id===item.id&&reply.destination===item.destination){
     if(reply.state==='delivered'){result='entregado';if(typeof reply.text==='string'&&reply.text.trim()&&Buffer.byteLength(reply.text,'utf8')<=12000)answer=reply.text;}
     if(reply.state==='not_sent')result='no_enviado';
    }
   }catch{}finally{clearTimeout(timer);current=null;busy=false;}
   emit(item,result,answer);
  }
  if(enabled&&queue.length&&!scheduled){scheduled=true;setImmediate(dispatch);}
 }
 return Object.freeze({preview,previewSet,confirm,setEnabled,status:(id,owner)=>{trim(now());const r=reports.get(id);return r?.owner===owner?r.result:null;},answer:(id,owner)=>{trim(now());const r=reports.get(id);return r?.owner===owner&&typeof r.answer==='string'?r.answer:null;},isEnabled:()=>enabled,choices:()=>[...allowed].map(([key,d])=>({key,label:d.label}))});
}
module.exports={createExternalSends};
