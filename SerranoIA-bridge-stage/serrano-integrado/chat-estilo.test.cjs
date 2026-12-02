'use strict';
const assert=require('node:assert/strict');
const t=require('node:test');
const {Readable}=require('node:stream');
const {createGroupPage}=require('./grupo-web.cjs');
async function call(page,method,url,body) {
 const req=Object.assign(Readable.from(body?[Buffer.from(body)]:[]),{method,url,headers:body?{'content-type':'application/x-www-form-urlencoded',accept:'application/json'}:{}});
 const out={};
 const res={writeHead(c,h){out.status=c;out.headers=h},end(x){out.body=String(x||'')}};
 await page(req,res,(r,title,html,code,options)=>{out.opts=options;r.writeHead(code||200,{});r.end(html)},x=>String(x).replaceAll('<','&lt;'));
 return out;
}
t('composer remains, authenticated response states update without resending',async()=>{
 let ran=0, finish;
 const g=createGroupPage({adapters:{Ollama:({id})=>{ran++;return new Promise(r=>{finish=()=>r({id,agent:'Ollama',state:'responded',text:'Hola <David>'})})}},timeoutMs:1000});
 const screen=await call(g,'GET','/grupo-jarvis');
 assert.match(screen.body,/id="grupo-form"/);assert.match(screen.body,/id="grupo-hilo"/);assert.equal(screen.opts.groupChat,true);
 const initial=JSON.parse((await call(g,'GET','/grupo-jarvis/estado')).body);
 const client=await call(g,'GET','/grupo-jarvis/cliente.js');assert.match(client.body,/new XMLHttpRequest/);assert.doesNotMatch(client.body,/location\.reload/);
 const post=new URLSearchParams({token:initial.token,id:initial.id,text:'Mi mensaje'}).toString();
 assert.equal((await call(g,'POST','/grupo-jarvis',post)).status,202);
 let state=JSON.parse((await call(g,'GET','/grupo-jarvis/estado')).body);
 assert.equal(state.messages[0].message,'Mi mensaje');assert.equal(state.pending,true);
 await call(g,'POST','/grupo-jarvis',post);assert.equal(ran,1);
 finish();await new Promise(setImmediate);
 state=JSON.parse((await call(g,'GET','/grupo-jarvis/estado')).body);
 assert.equal(state.messages[0].members[0].text,'Hola <David>');assert.equal(state.pending,false);
 assert.equal((await call(g,'POST','/grupo-jarvis',post.replace(initial.token,'invalid'))).status,403);
});
