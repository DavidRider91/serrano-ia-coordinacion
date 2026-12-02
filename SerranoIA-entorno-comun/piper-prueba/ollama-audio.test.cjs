'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {makeAudio}=require('./ollama-audio.cjs');
test('audio is scoped to the signed-in user and Ollama; no work for rejected input',async()=>{
 const sample=Buffer.alloc(46); sample.write('RIFF',0); sample.writeUInt32LE(38,4); sample.write('WAVEfmt ',8); sample.writeUInt32LE(16,16); sample.writeUInt16LE(1,20); sample.writeUInt16LE(1,22); sample.writeUInt32LE(8000,24); sample.writeUInt32LE(16000,28); sample.writeUInt16LE(2,32); sample.writeUInt16LE(16,34); sample.write('data',36); sample.writeUInt32LE(2,40);
 assert.equal(sample.toString('ascii',8,12),'WAVE');
 let generated=0;
 const audio=makeAudio({lookup:async(_,id)=>({ownerId:'d',id,agent:id==='externa'?'ChatGPT':'Ollama',text:id==='larga'?'a'.repeat(501):'Hola'}),voice:async t=>{assert.equal(t,'Hola');generated++;return {audio:sample};}});
 assert.equal((await audio({replyId:'ok'})).code,401);
 assert.equal((await audio({ownerId:'otro',replyId:'ok'})).code,404);
 assert.equal((await audio({ownerId:'d',replyId:'externa'})).code,404);
 assert.equal((await audio({ownerId:'d',replyId:'larga'})).code,422);
 const r=await audio({ownerId:'d',replyId:'ok'});
 assert.equal(r.code,200);assert.equal(r.headers['Cache-Control'],'no-store');assert.equal(generated,1);
});
