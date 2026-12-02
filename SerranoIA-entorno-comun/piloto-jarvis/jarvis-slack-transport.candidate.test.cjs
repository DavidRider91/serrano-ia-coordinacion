'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs/promises');
const os=require('node:os');
const path=require('node:path');
const {fixed,prepare}=require('./jarvis-slack-contract.cjs');
const {buildTransport}=require('./jarvis-slack-transport.candidate.cjs');
test('Transport: posts once, then reads only the confirmed thread and survives a read failure',async t=>{
 const directory=await fs.mkdtemp(path.join(os.tmpdir(),'jarvis-transport-'));
 const p=prepare('synthetic',1000);
 const parent='1796124085.962789', calls=[];
 let now=1000;
 const api=async(method,token,body)=>{
  calls.push(method);
  if(method==='chat.postMessage'){assert.equal(token,'xoxp-fixture');return {ok:true,channel:fixed.channel,ts:parent,message:{user:fixed.owner}};}
  assert.equal(token,'xoxb-fixture');
  assert.equal(body.channel,fixed.channel);assert.equal(body.ts,parent);
  if(calls.length===2)throw Error('fixture connection error');
  return {ok:true,messages:[{user:fixed.jarvis,thread_ts:parent,ts:'1796124125.072789',text:'SERRANOIA/1 '+p.intent.key+' OK\nVerified'}]};
 };
 const run=buildTransport({directory,userToken:'xoxp-fixture',botToken:'xoxb-fixture',api,sleep:async ms=>{now+=ms;},clock:()=>now});
 assert.equal(await run(p),'Verified');await assert.rejects(run(p),e=>e.code==='EEXIST');
 assert.deepEqual(calls,['chat.postMessage','conversations.replies','conversations.replies']);
 assert.doesNotMatch(await fs.readFile(path.join(directory,p.intent.key+'.intent.json'),'utf8'),/synthetic|fixture/);
});
