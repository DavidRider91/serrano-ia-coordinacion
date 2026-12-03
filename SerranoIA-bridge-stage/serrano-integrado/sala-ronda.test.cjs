'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {Readable}=require('node:stream');
const {createExternalSends}=require('./envios-externos.cjs');
const {createGroupPage}=require('./grupo-web.cjs');
const txt='hola ficticio';
const tick=()=>new Promise(resolve=>setImmediate(resolve));
test('una ronda muestra Qwen y las tres respuestas sin repetir ni reenviar',async()=>{
 const sends=[];
 const destinations=Object.fromEntries(['chatgpt','jarvis','codex'].map(k=>[k,{label:k,async send({id,text}){
  assert.equal(text,txt);sends.push(k);return {id,destination:k,state:'delivered',text:'OK '+k};
 }}]));
 const external=createExternalSends({destinations,hourlyLimit:6,audit(){}});
 external.setEnabled(true);
 const handle=createGroupPage({adapters:{Ollama:async({id,text})=>{
  assert.equal(text,txt);sends.push('qwen');return {id,agent:'Ollama',state:'responded',text:'OK qwen'};
 }},timeoutMs:1000,external,principal:'operador'});
 async function request(url,form,accept) {
  const b=form?Buffer.from(new URLSearchParams(form).toString()):null;
  const req=Object.assign(Readable.from(b?[b]:[]),{method:form?'POST':'GET',url,headers:{'content-type':'application/x-www-form-urlencoded',accept}});
  const r={writeHead(status){this.status=status;},end(text){this.html=text;}};
  await handle(req,r,(res,title,html,status)=>{res.status=status;res.html=html;},s=>s);
  return r;
 }
 const route='/grupo-jarvis';
 const page=await request(route);
 const token=/name="token" value="([^"]+)"/.exec(page.html)[1];
 const id=/name="id" value="([^"]+)"/.exec(page.html)[1];
 const submit=await request(route,{token,id,text:txt},'application/json');
 assert.equal(submit.status,202);await tick();assert.deepEqual(sends,['qwen']);
 const prepare=await request(route,{token,action:'preview_round',roundId:id});
 assert.equal(prepare.status,200);assert.deepEqual(sends,['qwen']);
 const ids=[...prepare.html.matchAll(/name="approvalId" value="([a-f0-9]{48})"/g)].map(m=>m[1]);assert.equal(ids.length,3);
 for(const approvalId of ids){assert.equal((await request(route,{token,action:'confirm',approvalId,reason:'prueba'})).status,202);await tick();}
 const result=JSON.parse((await request(route+'/estado')).html);
 assert.equal(result.messages.length,1);
 assert.deepEqual(result.messages[0].members.map(m=>m.text),['OK qwen','OK jarvis','OK chatgpt','OK codex']);
 assert.equal((await request(route,{token,action:'preview_round',roundId:id})).status,409);
 assert.equal((await request(route,{token,id,text:txt},'application/json')).status,202);
 await tick();assert.deepEqual(sends,['qwen','chatgpt','jarvis','codex']);
});
