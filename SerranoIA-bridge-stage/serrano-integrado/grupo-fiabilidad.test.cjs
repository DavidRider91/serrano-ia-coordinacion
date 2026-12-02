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
 const token=JSON.parse((await call('GET','/grupo-jarvis/estado')).body).token;
 for(let n=0;n<42;n++){
  const r=await call('POST','/grupo-jarvis',new URLSearchParams({token,id:newId(),text:'m'+n}).toString());
  assert.equal(r.status,202,'envío '+(n+1));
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
 assert.equal((await makeExistingChatGPTAdapter({handler:closed,enabled:true})({id,text:'x',signal})).state,'not_sent');
 assert.equal(posts,0);
});
