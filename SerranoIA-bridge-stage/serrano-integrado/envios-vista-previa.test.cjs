'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {Readable}=require('node:stream');
const {createExternalSends}=require('./envios-externos.cjs');
const {createGroupPage}=require('./grupo-web.cjs');
const text='Prueba ficticia <ñ>';
const tick=()=>new Promise(resolve=>setImmediate(resolve));
function setup(){
 const sends=[];
 const destinations=Object.fromEntries(['chatgpt','jarvis','codex'].map(k=>[k,{label:k,async send({id,text}){
  sends.push({k,text});return {id,destination:k,state:'delivered',text:'OK'};
 }}]));
 const external=createExternalSends({destinations,hourlyLimit:6,audit(){}});
 external.setEnabled(true);
 const handle=createGroupPage({adapters:{},timeoutMs:1000,external,principal:'operador'});
 const request=async(method,form)=>{
  const body=form?Buffer.from(new URLSearchParams(form).toString()):null;
  const req=Object.assign(Readable.from(body?[body]:[]),{method,url:'/grupo-jarvis',headers:{'content-type':'application/x-www-form-urlencoded'}});
  let result;
  await handle(req,{},(r,t,html,status)=>{result={html,status};},s=>s);
  return result;
 };
 return {sends,request,external};
}
const getToken=s=>/name="token" value="([^"]+)"/.exec(s)[1];
const ids=s=>[...s.matchAll(/name="approvalId" value="([a-f0-9]{48})"/g)].map(x=>x[1]);
test('la web muestra un texto y tres autorizaciones sin despachar al preparar',async()=>{
 const {sends,request}=setup();
 const token=getToken((await request('GET')).html);
 const view=await request('POST',{token,action:'preview_set',text});
 assert.equal(view.status,200);assert.match(view.html,/Prueba ficticia &lt;ñ&gt;/);
 const [a,b,c]=ids(view.html);assert.equal(new Set([a,b,c]).size,3);
 assert.deepEqual(sends,[]);
 const confirm=await request('POST',{token,action:'confirm',approvalId:b,reason:'prueba'});
 assert.equal(confirm.status,202);assert.ok(ids(confirm.html).includes(c));
 await tick();assert.deepEqual(sends,[{k:'jarvis',text}]);
 const check=await request('POST',{token,action:'status',approvalId:b});
 assert.equal(check.status,200);assert.match(check.html,/OK/);assert.ok(ids(check.html).includes(c));
 assert.equal((await request('POST',{token,action:'confirm',approvalId:b,reason:'prueba'})).status,409);
 assert.equal(sends.length,1);
});
test('editar invalida las autorizaciones restantes del texto anterior',async()=>{
 const {sends,request}=setup();
 const token=getToken((await request('GET')).html);
 const [id]=ids((await request('POST',{token,action:'preview_set',text})).html);
 const newer=await request('POST',{token,action:'preview_set',text:'Otro borrador'});
 assert.equal(newer.status,200);
 assert.equal((await request('POST',{token,action:'confirm',approvalId:id,reason:'prueba'})).status,409);
 assert.equal(sends.length,0);
});
