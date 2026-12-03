'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {makeCodexSalaLane}=require('./codex-cola-sala.cjs');
const {makeDirectRunner}=require('./codex-nipogi-direct-runner.cjs');
const threadId='destino-fixture', text='Mensaje ficticio', id='d'.repeat(48);
function setup(mode){
 let ready=true,starts=0,begins=0;
 const journal={load:()=>null,intent(){if(mode==='cut')ready=false;},ack:(id,threadId,turnId)=>({turnId})};
 const lane=makeCodexSalaLane({threadId,makeRunner:makeDirectRunner,journal,ready:()=>ready,openSession:()=>({
  prepare:async()=>{},
  begin:async({input})=>{assert.ok(input.endsWith(JSON.stringify({message:text})));begins++;return {threadId,turnId:'turno-fixture'};},
  result:async()=>({threadId,turnId:'turno-fixture',status:'completed',text:'OK'})
 })});
 const ctl=new AbortController();
 const send=(other=id)=>lane.destination.send({id:other,text,signal:ctl.signal,canStart:()=>true,markStarted:()=>{starts++;}});
 return {lane,ctl,send,counters:()=>[starts,begins]};
}
test('cola local, una sola entrega y acuse asociado al recibo original',async()=>{
 const f=setup(),send=f.send();
 assert.deepEqual(await f.send('e'.repeat(48)),{id:'e'.repeat(48),destination:'codex',state:'not_sent'});
 assert.equal(await f.lane.tick(),true);
 assert.deepEqual(await send,{id,destination:'codex',state:'delivered',text:'OK'});
 assert.deepEqual(f.counters(),[1,1]);
 assert.equal(await f.lane.tick(),false);
});
test('revocar justo antes del inicio o mientras está en cola cierra sin turno',async()=>{
 for(const mode of ['cut','abort']){
  const f=setup(mode),send=f.send();
  if(mode==='abort')f.ctl.abort();
  await f.lane.tick();
  assert.deepEqual(await send,{id,destination:'codex',state:'not_sent'});
  assert.deepEqual(f.counters(),[0,0]);
 }
});
