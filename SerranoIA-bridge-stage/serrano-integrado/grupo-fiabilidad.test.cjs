'use strict';
// Pruebas aisladas: adaptadores simulados, sin red, sin credenciales y sin envíos reales.
const assert=require('node:assert/strict');
const t=require('node:test');
const {randomBytes}=require('node:crypto');
const {createGroup}=require('./grupo.cjs');
const {createGroupPage}=require('./grupo-web.cjs');
const {makeCodexAdapter,makeJarvisAdapter}=require('./grupo-destinos.cjs');
const {makeExistingChatGPTAdapter}=require('./chatgpt-existente.cjs');
const newId=()=>randomBytes(16).toString('hex');
const ollamaOk=async({id})=>({id,agent:'Ollama',state:'responded',text:'ok'});

t('el grupo sigue admitiendo mensajes después de 40 rondas terminadas',async()=>{
 const g=createGroup({adapters:{Ollama:ollamaOk},limit:40});
 const ids=[];
 for(let n=0;n<45;n++){const id=newId();ids.push(id);await g.submit({id,text:'m'+n,approval:true}).done;}
 assert.equal(g.status(ids[0]),null,'la ronda terminada más antigua se libera');
 assert.equal(g.status(ids[44]).members[0].state,'responded');
});

t('las rondas en curso no se descartan para hacer sitio',async()=>{
 const release=[];
 const g=createGroup({adapters:{Ollama:({id})=>new Promise(r=>release.push(()=>r({id,agent:'Ollama',state:'responded',text:'ok'})))},limit:2,timeoutMs:60000});
 const a=newId(),b=newId();
 g.submit({id:a,text:'a',approval:true});g.submit({id:b,text:'b',approval:true});
 assert.throws(()=>g.submit({id:newId(),text:'c',approval:true}),/Limite/);
 assert.equal(g.status(a).members[0].state,'pending');
 await new Promise(setImmediate);assert.equal(release.length,2);
 release.forEach(f=>f());await new Promise(setImmediate);
 assert.equal(g.status(a).members[0].state,'responded');
});

t('la vista del grupo no falla cuando se libera una ronda antigua',async()=>{
 const page=createGroupPage({adapters:{Ollama:ollamaOk},timeoutMs:1000});
 const {Readable}=require('node:stream');
 const call=async(method,url,body)=>{const req=Object.assign(Readable.from(body?[Buffer.from(body)]:[]),{method,url,headers:body?{'content-type':'application/x-www-form-urlencoded',accept:'application/json'}:{}});const out={};await page(req,{writeHead(c){out.status=c;},end(x){out.body=String(x||'');}},(r,ti,html,code)=>{r.writeHead(code||200);r.end(html);},String);return out;};
 let {token,id}=JSON.parse((await call('GET','/grupo-jarvis/estado')).body);
 for(let n=0;n<42;n++){
  const r=await call('POST','/grupo-jarvis',new URLSearchParams({token,id,text:'m'+n}).toString());
  assert.equal(r.status,202,'envío '+(n+1));
  id=JSON.parse(r.body).nextId;
  await new Promise(setImmediate);
 }
 const state=await call('GET','/grupo-jarvis/estado');
 assert.equal(state.status,200);
 assert.equal(JSON.parse(state.body).messages.at(-1).message,'m41');
});

t('Codex ocupado o desconectado se muestra como «No enviado», no como entrega sin confirmar',async()=>{
 let posts=0;
 const busy=async(req,res)=>{if(req.method==='POST')posts++;res.writeHead(200);res.end(JSON.stringify({id:'',state:'claimed',nonce:''}));};
 const reply=await makeCodexAdapter(()=>busy)({id:'a'.repeat(32),text:'hola',signal:new AbortController().signal});
 assert.deepEqual(reply,{id:'a'.repeat(32),agent:'Codex',state:'not_sent'});
 assert.equal(posts,0);
 const g=createGroupPage({adapters:{Codex:makeCodexAdapter(()=>busy)},timeoutMs:1000});
 assert.ok(g);
 const grp=createGroup({adapters:{Codex:makeCodexAdapter(()=>null)}});
 const id=newId();const view=await grp.submit({id,text:'x',approval:true}).done;
 assert.equal(view.members.find(m=>m.name==='Codex').state,'not_sent');
});

t('Jarvis sin manejador y ChatGPT cerrado tampoco envían nada',async()=>{
 const signal=new AbortController().signal,id='b'.repeat(32);
 assert.equal((await makeJarvisAdapter(()=>null)({id,text:'x',signal})).state,'not_sent');
 let posts=0;
 const closed=async(req,res)=>{if(req.method==='POST')posts++;res.writeHead(200);res.end('<main data-availability="cerrado"></main>');};
 assert.equal((await makeExistingChatGPTAdapter({handler:closed,enabled:true,groupAllowed:()=>true})({id,text:'x',signal})).state,'not_sent');
 assert.equal(posts,0);
});

function webHarness(page){
 const {Readable}=require('node:stream');
 return async(method,url,body)=>{
  const req=Object.assign(Readable.from(body?[Buffer.from(body)]:[]),{method,url,headers:body?{'content-type':'application/x-www-form-urlencoded',accept:'application/json'}:{}});
  const out={};await page(req,{writeHead(code){out.status=code;},end(x){out.body=String(x||'');}},(r,title,html,code)=>{r.writeHead(code||200);r.end(html);},String);return out;
 };
}
t('reintentar tras retirar la ronda, o caducar su ID, nunca vuelve a enviar',async()=>{
 const {RETRY_WINDOW_MS}=require('./grupo.cjs');
 let clock=1800000000000, sent=0;
 const call=webHarness(createGroupPage({now:()=>clock,adapters:{Ollama:async x=>{sent++;return ollamaOk(x);}}}));
 const {token,id:first}=JSON.parse((await call('GET','/grupo-jarvis/estado')).body);
 const post=(id,text)=>call('POST','/grupo-jarvis',new URLSearchParams({token,id,text}).toString());
 let id=first;
 for(let n=0;n<42;n++){
  const res=await post(id,'ronda '+n);
  assert.equal(res.status,202);
  id=JSON.parse(res.body).nextId;
  await new Promise(setImmediate);
 }
 assert.equal((await call('GET','/grupo-jarvis/'+first)).status,404);
 const archived=await post(first,'ronda 0');
 assert.equal(archived.status,202);
 assert.equal(JSON.parse(archived.body).archived,true);
 assert.equal((await post(first,'texto distinto')).status,400);
 assert.equal(sent,42);
 assert.equal(JSON.parse((await call('GET','/grupo-jarvis/estado')).body).messages.some(x=>x.id===first),false);
 clock+=RETRY_WINDOW_MS;
 const stale=await post(first,'ronda 0');
 assert.equal(stale.status,409);
 assert.equal(JSON.parse(stale.body).code,'invalid_or_expired_id');
 assert.equal(sent,42);
 const fresh=JSON.parse((await call('GET','/grupo-jarvis/estado')).body).id;
 assert.equal((await post(fresh,'nueva ronda')).status,202);
 await new Promise(setImmediate);assert.equal(sent,43);
});
t('si se alcanza el límite de recibos no se borran para admitir otro envío',async()=>{
 const {RETRY_WINDOW_MS}=require('./grupo.cjs');
 let clock=1800000000000,sent=0;
 const g=createGroup({limit:1,maxReceipts:2,now:()=>clock,adapters:{Ollama:async x=>{sent++;return ollamaOk(x);}}});
 const a=newId(),b=newId(),c=newId(),expiry=clock+RETRY_WINDOW_MS;
 await g.submit({id:a,text:'a',approval:true,expiresAt:expiry}).done;
 await g.submit({id:b,text:'b',approval:true,expiresAt:expiry}).done;
 assert.throws(()=>g.submit({id:c,text:'c',approval:true}),/Capacidad/);
 assert.equal(g.submit({id:a,text:'a',approval:true,expiresAt:expiry}).archived,true);
 assert.equal(sent,2);
 clock=expiry;
 await g.submit({id:c,text:'c',approval:true}).done;
 assert.equal(sent,3);
});
t('una respuesta inesperada posterior al POST queda sin confirmar en los tres destinos',async()=>{
 let posts=0;
 const unexpected=(page)=>async(req,res)=>{
  if(req.method==='POST'){posts++;res.writeHead(500);return res.end('indeterminado');}
  res.writeHead(200);return res.end(page);
 };
 const nonce='6'.repeat(48);
 const adapters={
  Jarvis:makeJarvisAdapter(()=>unexpected('<main data-ready="1"><input name="nonce" value="'+nonce+'"></main>')),
  Codex:makeCodexAdapter(()=>unexpected(JSON.stringify({nonce}))),
  ChatGPT:makeExistingChatGPTAdapter({handler:unexpected('<main data-availability="abierto"><input type="hidden" id="token" value="'+nonce+'"></main>'),enabled:true,groupAllowed:()=>true})
 };
 const id=newId(),signal=new AbortController().signal;
 const replies=await Promise.all(Object.values(adapters).map(send=>send({id,text:'mensaje sintético',signal})));
 assert.equal(posts,3);
 assert.deepEqual(replies.map(x=>x?.state||'unconfirmed'),['unconfirmed','unconfirmed','unconfirmed']);
});
