'use strict';
const {createHash}=require('node:crypto');
const members=Object.freeze(['Ollama','Jarvis','ChatGPT','Codex']);
const RETRY_WINDOW_MS=24*60*60*1000;
function createGroup({adapters={},timeoutMs=8000,limit=40,maxReceipts=4096,now=Date.now}={}){
 const byId=new Map();
 // El recibo no conserva texto ni respuestas; sobrevive a la retirada del historial.
 const receipts=new Map();
 function view(r){return {id:r.id,members:members.map(name=>({name,...r.states[name]}))};}
 function status(id){const r=byId.get(id);return r?view(r):null;}
 function submit({id,text,approval,expiresAt=now()+RETRY_WINDOW_MS}={}){
  if(approval!==true||typeof id!=='string'||!/^[a-f0-9]{32}$/.test(id)||typeof text!=='string'||!text.trim()||Buffer.byteLength(text,'utf8')>4000)throw Error('Envio no autorizado o datos invalidos.');
  const time=now();
  if(!Number.isSafeInteger(expiresAt)||expiresAt<=time||expiresAt>time+RETRY_WINDOW_MS)throw Error('El formulario ha caducado.');
  for(const [key,receipt] of receipts)if(receipt.expiresAt<=time&&!byId.has(key))receipts.delete(key);
  const digest=createHash('sha256').update(text).digest('hex');
  const previous=receipts.get(id);
  if(previous){
   if(previous.digest!==digest)throw Error('El identificador ya corresponde a otro mensaje.');
   const existing=byId.get(id);
   return {id,replayed:true,archived:!existing,done:existing?existing.done:Promise.resolve(null)};
  }
  if(receipts.size>=maxReceipts)throw Error('Capacidad de reintentos agotada temporalmente.');
  if(byId.size>=limit){
   // Libera la ronda terminada más antigua; las rondas en curso nunca se descartan.
   const finished=[...byId.values()].find(r=>r.evictable);
   if(!finished)throw Error('Limite de la sesion de prueba.');
   byId.delete(finished.id);
  }
  const states=Object.fromEntries(members.map(name=>[name,{state:'pending'}]));
  const record={id,states,done:null,evictable:false};
  receipts.set(id,{digest,expiresAt});
  byId.set(id,record);
  record.done=Promise.all(members.map(async name=>{
   // Aceptar una ronda nunca autoriza una salida externa.
   if(name!=='Ollama'){states[name]={state:'not_sent'};return;}
   const adapter=Object.hasOwn(adapters,name)&&adapters[name];
   if(typeof adapter!=='function'){states[name]={state:'unavailable'};return;}
   const abort=new AbortController();
   let timer;
   try{
    const reply=await Promise.race([
      Promise.resolve().then(()=>adapter({id,text,signal:abort.signal})),
      new Promise(resolve=>{timer=setTimeout(()=>{abort.abort();resolve(null);},timeoutMs);})
    ]);
    if(!reply||reply.id!==id||reply.agent!==name){states[name]={state:'unconfirmed'};return;}
    if(reply.state==='received'){states[name]={state:'received'};return;}
    if(reply.state==='not_sent'){states[name]={state:'not_sent'};return;}
    if(reply.state==='responded'&&typeof reply.text==='string'&&reply.text.trim()&&Buffer.byteLength(reply.text,'utf8')<=12000){states[name]={state:'responded',text:reply.text};return;}
    states[name]={state:'unconfirmed'};
   }catch{states[name]={state:'unconfirmed'};}
   finally{clearTimeout(timer);}
  })).then(()=>{
   record.evictable=members.every(name=>!['pending','received'].includes(states[name].state));
   return view(record);
  });
  return {id,done:record.done};
 }
 return {submit,status};
}
module.exports={members,createGroup,RETRY_WINDOW_MS};