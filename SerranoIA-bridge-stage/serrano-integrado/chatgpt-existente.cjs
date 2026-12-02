'use strict';
const {Readable}=require('node:stream');
const {setTimeout:sleep}=require('node:timers/promises');
const GROUP_SEND=Symbol.for('serrano.groupSend');
const ROOT='/sesion/chatgpt';
async function call(handler,method,url,data,groupSend){
 const b=data===undefined?null:Buffer.from(JSON.stringify(data),'utf8');
 const req=Object.assign(Readable.from(b?[b]:[]),{method,url,headers:b?{'content-length':String(b.length),'content-type':'application/json'}:{}});
 if(groupSend)req[GROUP_SEND]=groupSend;
 let status=0,body='';
 const res={headersSent:false,destroyed:false,writeHead(code){status=code;this.headersSent=true;},end(v){body=String(v||'');}};
 await handler(req,res);
 return {status,body};
}
// groupAllowed es la autorización del grupo, distinta de la del botón individual.
// Se consulta en cada envío; sin ella, el crédito abierto del botón individual no basta.
function makeExistingChatGPTAdapter({handler,enabled=false,groupAllowed=()=>false,pollMs=1000,maxPoll=90}={}){
 if(!enabled)return undefined;
 if(typeof handler!=='function')throw TypeError('Se requiere el manejador del ChatGPT existente.');
 return async function existingChatGPT({id,text,signal,canStart=()=>true,markStarted=()=>{}}){
  if(typeof id!=='string'||!/^[a-f0-9]{32}$/.test(id)||typeof text!=='string'||!signal||signal.aborted)return null;
  const notSent={id,agent:'ChatGPT',state:'not_sent'};
  const allowed=()=>{try{return !signal.aborted&&canStart()===true&&groupAllowed()===true;}catch{return false;}};
  if(!allowed())return notSent;
  const page=await call(handler,'GET',ROOT);
  if(page.status!==200||!page.body.includes('data-availability="abierto"')||signal.aborted)return notSent;
  const token=/<input type="hidden" id="token" value="([a-f0-9]{48})">/.exec(page.body)?.[1];
  if(!token||!allowed())return notSent;
  let started=false;
  const accepted=await call(handler,'POST',ROOT+'/enviar',{token,prompt:text},{allowed,markStarted:()=>{started=true;markStarted();}});
  if(accepted.status!==202)return null; // Un POST intentado no permite afirmar que no se envió.
  for(let i=0;i<maxPoll;i++){
   const lookup=await call(handler,'GET',ROOT+'/estado/'+token);
   if(lookup.status!==200)return null;
   let state;try{state=JSON.parse(lookup.body);}catch{return null;}
   if(state?.state==='completado'&&typeof state.text==='string')return {id,agent:'ChatGPT',state:'responded',text:state.text};
   if(state?.state==='cancelado_antes_envio')return notSent;
   if(state?.state==='error')return null;
   if(!['pensando','ejecutando'].includes(state?.state))return null;
   if(signal.aborted&&started)return null;
   // Tras un corte durante la preparación, esperar el acuse explícito de
   // cancelación antes de mostrar «No enviado»; no equivale a reenviar.
   if(i+1<maxPoll)await sleep(pollMs);
  }
  return null;
 };
}
// Autorización del grupo en archivo propio, nunca en policy.json del botón individual.
// El permiso v1 se consume una vez; v2 permite una nueva habilitación administrativa con ID nuevo.
function readGroupPermit(file){
 try{
  const fs=require('node:fs');
  if(fs.statSync(file).size>256)return null;
  const v=JSON.parse(fs.readFileSync(file,'utf8').replace(/^\uFEFF/,''));
  if(!v||Array.isArray(v)||v.grupoChatGPT!==true)return null;
  if(Object.keys(v).length===2&&v.version===1)return 'legacy-v1';
  if(Object.keys(v).length===3&&v.version===2&&typeof v.permitId==='string'&&/^[a-f0-9]{48}$/.test(v.permitId))return v.permitId;
  return null;
 }catch{return null;}
}
function readGroupAuthorization(file){return readGroupPermit(file)!==null;}
// Destino de los envíos externos aprobados uno a uno desde el grupo (envios-externos.cjs).
// Reutiliza el botón individual con su crédito y su límite diario, y exige además la autorización del grupo.
function makeChatGPTDestination({handler,groupAllowed=()=>false,pollMs=1000,maxPoll=55}={}){
 const ask=makeExistingChatGPTAdapter({handler,enabled:true,groupAllowed,pollMs,maxPoll});
 return Object.freeze({label:'ChatGPT',send:async({id,text,signal,canStart=()=>true,markStarted=()=>{}})=>{
  if(typeof id!=='string'||!/^[a-f0-9]{48}$/.test(id))return null;
  const reply=await ask({id:id.slice(0,32),text,signal,canStart,markStarted});
  if(reply?.state==='responded')return {id,destination:'chatgpt',state:'delivered',text:reply.text};
  if(reply?.state==='not_sent')return {id,destination:'chatgpt',state:'not_sent'};
  return null; // Sin confirmación fiable: queda «sin confirmar» y no se reenvía.
 }});
}
module.exports={makeExistingChatGPTAdapter,readGroupAuthorization,readGroupPermit,makeChatGPTDestination};