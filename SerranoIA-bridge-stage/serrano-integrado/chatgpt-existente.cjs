'use strict';
const {Readable}=require('node:stream');
const {setTimeout:sleep}=require('node:timers/promises');
const ROOT='/sesion/chatgpt';
async function call(handler,method,url,data){
 const b=data===undefined?null:Buffer.from(JSON.stringify(data),'utf8');
 const req=Object.assign(Readable.from(b?[b]:[]),{method,url,headers:b?{'content-length':String(b.length),'content-type':'application/json'}:{}});
 let status=0,body='';
 const res={headersSent:false,destroyed:false,writeHead(code){status=code;this.headersSent=true;},end(v){body=String(v||'');}};
 await handler(req,res);
 return {status,body};
}
function makeExistingChatGPTAdapter({handler,enabled=false,pollMs=1000,maxPoll=90}={}){
 if(!enabled)return undefined;
 if(typeof handler!=='function')throw TypeError('Se requiere el manejador del ChatGPT existente.');
 return async function existingChatGPT({id,text,signal}){
  if(typeof id!=='string'||!/^[a-f0-9]{32}$/.test(id)||typeof text!=='string'||!signal||signal.aborted)return null;
  const notSent={id,agent:'ChatGPT',state:'not_sent'};
  const page=await call(handler,'GET',ROOT);
  if(page.status!==200||!page.body.includes('data-availability="abierto"')||signal.aborted)return notSent;
  const token=/<input type="hidden" id="token" value="([a-f0-9]{48})">/.exec(page.body)?.[1];
  if(!token)return notSent;
  const accepted=await call(handler,'POST',ROOT+'/enviar',{token,prompt:text});
  if(accepted.status!==202)return null; // Un POST intentado no permite afirmar que no se envió.
  for(let i=0;i<maxPoll&&!signal.aborted;i++){
   const lookup=await call(handler,'GET',ROOT+'/estado/'+token);
   if(lookup.status!==200)return null;
   let state;try{state=JSON.parse(lookup.body);}catch{return null;}
   if(state?.state==='completado'&&typeof state.text==='string')return {id,agent:'ChatGPT',state:'responded',text:state.text};
   if(state?.state==='error')return null;
   if(!['pensando','ejecutando'].includes(state?.state))return null;
   if(i+1<maxPoll)await sleep(pollMs,undefined,{signal});
  }
  return null;
 };
}
module.exports={makeExistingChatGPTAdapter};