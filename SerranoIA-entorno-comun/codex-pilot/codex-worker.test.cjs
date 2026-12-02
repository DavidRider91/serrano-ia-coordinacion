'use strict';
const test=require('node:test'),a=require('node:assert/strict');
const {makeWorker}=require('./codex-worker.cjs');
const threadId='fixed-thread',id='a'.repeat(32),lease='b'.repeat(32),job={threadId,id,lease,prompt:'synthetic'};
test('records before accepting the exact completed turn and retries only exact acknowledgments',async()=>{
 let begins=0, receipts=0;const seen=[];
 const w=makeWorker({threadId,pause:async()=>{},request:async(op,body)=>{
  seen.push(op);a.equal(body.threadId,threadId);
  if(op==='claim')return {job};
  if(op==='receipt'&&++receipts===1)throw Error('lost reply');
  if(op==='complete')a.equal(body.result,'exact');
  return {state:'ok'};
 },codex:{begin:async()=>{begins++;return {threadId,turnId:'one'};},result:async()=>{a.equal(receipts,2);return {threadId,turnId:'one',status:'completed',text:'exact'};}}});
 a.equal((await w()).state,'done');a.equal(begins,1);a.deepEqual(seen,['claim','receipt','receipt','complete']);
});
test('quarantines a wrong Codex result and never starts a second turn',async()=>{
 const seen=[];let begins=0;
 const w=makeWorker({threadId,pause:async()=>{},request:async(op)=>{seen.push(op);return op==='claim'?{job}:{};},codex:{begin:async()=>{begins++;return {threadId,turnId:'one'};},result:async()=>({threadId,turnId:'not-one',status:'completed',text:'wrong'})}});
 a.equal((await w()).state,'needs_reconciliation');a.equal(begins,1);a.deepEqual(seen,['claim','receipt','uncertain']);
});
