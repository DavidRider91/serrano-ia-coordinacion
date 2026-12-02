'use strict';
// Separación entre el botón individual de ChatGPT y la autorización del grupo.
// Pruebas aisladas: transporte simulado, sin red, sin credenciales y sin envíos reales.
const assert=require('node:assert/strict');
const t=require('node:test');
const fs=require('node:fs');
const os=require('node:os');
const path=require('node:path');
const {Readable}=require('node:stream');
const {randomBytes}=require('node:crypto');
const {makeExistingChatGPTAdapter,readGroupAuthorization}=require('./chatgpt-existente.cjs');
const {createGroup}=require('./grupo.cjs');
const {createChat}=require('../SerranoIA-candidato/lib/chatgpt.cjs');
const {prepareConsumptionState}=require('../SerranoIA-candidato/lib/consumo.cjs');

const newId=()=>randomBytes(16).toString('hex');
const signal=()=>new AbortController().signal;
const tmp=()=>fs.mkdtempSync(path.join(os.tmpdir(),'serrano-permiso-'));
// Manejador simulado con la ventana del botón individual ABIERTA.
function openHandler(){
 const calls={get:0,post:0};
 const nonce='7'.repeat(48);
 const handler=async(req,res)=>{
  if(req.method==='POST'){calls.post++;res.writeHead(202);return res.end(JSON.stringify({state:'pensando'}));}
  calls.get++;
  if(req.url.startsWith('/sesion/chatgpt/estado/')){res.writeHead(200);return res.end(JSON.stringify({state:'completado',text:'respuesta simulada'}));}
  res.writeHead(200);res.end('<main data-availability="abierto"><input type="hidden" id="token" value="'+nonce+'"></main>');
 };
 return {handler,calls};
}

t('con el botón individual abierto y el grupo sin autorizar, el grupo no toca ChatGPT',async()=>{
 const {handler,calls}=openHandler();
 const send=makeExistingChatGPTAdapter({handler,enabled:true});
 const id=newId();
 assert.deepEqual(await send({id,text:'x',signal:signal()}),{id,agent:'ChatGPT',state:'not_sent'});
 assert.deepEqual(calls,{get:0,post:0},'ni siquiera abre la página del botón individual');
});

t('la autorización del grupo se comprueba en cada envío, no al arrancar',async()=>{
 const {handler,calls}=openHandler();
 let allowed=false;
 const send=makeExistingChatGPTAdapter({handler,enabled:true,groupAllowed:()=>allowed,pollMs:1,maxPoll:2});
 assert.equal((await send({id:newId(),text:'x',signal:signal()})).state,'not_sent');
 allowed=true;
 assert.equal((await send({id:newId(),text:'x',signal:signal()})).state,'responded');
 assert.equal(calls.post,1);
 allowed=false;
 assert.equal((await send({id:newId(),text:'x',signal:signal()})).state,'not_sent');
 assert.equal(calls.post,1,'retirar la autorización corta el siguiente envío');
});

t('una autorización que falla o no es exactamente true cierra el grupo',async()=>{
 const {handler,calls}=openHandler();
 for(const groupAllowed of [()=>{throw Error('x');},()=>'true',()=>1,()=>({}),'true',null]){
  const send=makeExistingChatGPTAdapter({handler,enabled:true,groupAllowed});
  assert.equal((await send({id:newId(),text:'x',signal:signal()})).state,'not_sent');
 }
 assert.deepEqual(calls,{get:0,post:0});
});

t('el archivo del grupo solo autoriza con su contenido exacto',()=>{
 const dir=tmp(),file=path.join(dir,'grupo-autorizacion.json');
 assert.equal(readGroupAuthorization(file),false,'sin archivo, cerrado');
 const cases=[
  ['{"enabled":true,"creditVerifiedAtMs":1,"creditValidUntilMs":2,"maxAttempts":3}',false], // forma de policy.json
  ['{"version":1,"grupoChatGPT":"true"}',false],
  ['{"version":1,"grupoChatGPT":true,"extra":1}',false],
  ['{"version":2,"grupoChatGPT":true}',false],
  ['[true]',false],
  ['no es json',false],
  ['{"version":1,"grupoChatGPT":true,"x":"'+'a'.repeat(300)+'"}',false],
  ['﻿{"version":1,"grupoChatGPT":true}',true],
  ['{"version":1,"grupoChatGPT":true}',true],
 ];
 for(const [text,expected] of cases){fs.writeFileSync(file,text);assert.equal(readGroupAuthorization(file),expected,text.slice(0,60));}
 assert.equal(readGroupAuthorization(dir),false,'un directorio no autoriza');
 fs.rmSync(dir,{recursive:true,force:true});
});

t('el botón individual funciona igual sin autorización del grupo',async()=>{
 const stateDir=tmp();
 await prepareConsumptionState(stateDir);
 const now=()=>Date.parse('2026-12-02T20:00:00Z');
 const policy={enabled:true,creditVerifiedAtMs:now()-60000,creditValidUntilMs:now()+3600000,maxAttempts:3};
 let sent=0;
 const handle=createChat({readPolicy:()=>policy,stateDir,now,transport:async()=>{sent++;return {status:'completed',output:[{type:'message',role:'assistant',content:[{type:'output_text',text:'hola simulado'}]}]};}});
 const call=async(method,url,data)=>{
  const b=data&&Buffer.from(JSON.stringify(data));
  const req=Object.assign(Readable.from(b?[b]:[]),{method,url,headers:b?{'content-length':String(b.length),'content-type':'application/json'}:{}});
  let status=0,body='';
  await handle(req,{headersSent:false,destroyed:false,writeHead(s){status=s;this.headersSent=true;},end(v){body=String(v||'');}});
  return {status,body};
 };
 const page=await call('GET','/sesion/chatgpt');
 assert.ok(page.body.includes('data-availability="abierto"'));
 const token=/id="token" value="([a-f0-9]{48})"/.exec(page.body)[1];
 assert.equal((await call('POST','/sesion/chatgpt/enviar',{token,prompt:'hola'})).status,202);
 for(let i=0;i<50&&sent===0;i++)await new Promise(r=>setTimeout(r,5));
 await new Promise(r=>setTimeout(r,20));
 const state=JSON.parse((await call('GET','/sesion/chatgpt/estado/'+token)).body);
 assert.equal(state.state,'completado');
 assert.equal(sent,1);
 fs.rmSync(stateDir,{recursive:true,force:true});
});

t('aun con las dos autorizaciones, el cierre de salidas del grupo sigue mandando',async()=>{
 const {handler,calls}=openHandler();
 const g=createGroup({adapters:{ChatGPT:makeExistingChatGPTAdapter({handler,enabled:true,groupAllowed:()=>true})},timeoutMs:500});
 const view=await g.submit({id:newId(),text:'x',approval:true}).done;
 assert.equal(view.members.find(m=>m.name==='ChatGPT').state,'not_sent');
 assert.deepEqual(calls,{get:0,post:0});
});
