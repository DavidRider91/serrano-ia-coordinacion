'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const valid=/^[a-f0-9]{32}$/;
const validTurn=/^[A-Za-z0-9_-]{1,128}$/;
function openSpool(dir,key){
 if(!Buffer.isBuffer(key)||key.length!==32)throw Error('invalid key');
 fs.mkdirSync(dir,{recursive:true});
 const file=id=>{if(typeof id!=='string'||!valid.test(id))throw Error('invalid id');return path.join(dir,id+'.enc');};
 const aad=id=>Buffer.from('serrano/codex/spool/v1/'+id);
 function get(id){let data;try{data=fs.readFileSync(file(id));}catch(e){if(e.code==='ENOENT')return null;throw e;}
  if(data.length<29||data.length>96000)throw Error('invalid record');
  const d=crypto.createDecipheriv('aes-256-gcm',key,data.subarray(0,12));
  d.setAAD(aad(id));d.setAuthTag(data.subarray(12,28));
  return JSON.parse(Buffer.concat([d.update(data.subarray(28)),d.final()]));
 }
 function save(id,rec){
  const iv=crypto.randomBytes(12), c=crypto.createCipheriv('aes-256-gcm',key,iv);
  c.setAAD(aad(id));const buf=Buffer.concat([c.update(JSON.stringify(rec)),c.final()]);
  const f=file(id), temp=f+'.'+crypto.randomBytes(8).toString('hex')+'.tmp';
  const fd=fs.openSync(temp,'wx',0o600);
  try{fs.writeFileSync(fd,Buffer.concat([iv,c.getAuthTag(),buf])); fs.fsyncSync(fd);}
  finally{fs.closeSync(fd);}
  try{fs.renameSync(temp,f);}finally{if(fs.existsSync(temp))fs.unlinkSync(temp);}
  return rec;
 }
 function put(id,prompt){
  if(typeof prompt!=='string'||!prompt.trim()||Buffer.byteLength(prompt)>8192)throw Error('invalid prompt');
  const prior=get(id);if(prior){if(prior.prompt!==prompt)throw Error('id already used');return prior;}
  if(fs.readdirSync(dir).filter(x=>x.endsWith('.enc')).length>=2000)throw Error('spool is full');
  return save(id,{id,prompt,state:'queued',created:Date.now()});
 }
 function claim(supportsCancellation=false, allowUncertain=false){
  const list=fs.readdirSync(dir).filter(x=>/^[a-f0-9]{32}\.enc$/.test(x)).map(x=>get(x.slice(0,-4)));
  if(list.some(r=>r.state==='claimed'||(!allowUncertain&&r.state==='uncertain')))return null;
  const r=list.filter(x=>x.state==='queued').sort((a,b)=>a.created-b.created)[0];
  return r?save(r.id,{...r,state:'claimed',supportsCancellation:supportsCancellation===true,lease:crypto.randomBytes(16).toString('hex')}):null;
 }
 function recordTurn(id,lease,turnId){
  if(typeof turnId!=='string'||!validTurn.test(turnId))throw Error('invalid turn id');
  const r=get(id);if(!r||r.lease!==lease||!(r.state==='claimed'||(r.state==='uncertain'&&r.turnId===turnId)))throw Error('invalid claimed record');
  if(r.turnId){if(r.turnId!==turnId)throw Error('turn already recorded');return r;}
  return save(id,{...r,turnId});
 }
 function cancel(id){
  const r=get(id);if(!r)throw Error('unknown job');
  if(r.state==='queued')return save(id,{...r,state:'cancelled',finished:Date.now()});
  if(r.state==='claimed'&&!r.cancelRequested)return save(id,{...r,cancelRequested:true});
  return r;
 }
 function finish(id,lease,turnId,kind,reason){
  const r=get(id);
  if(!['failed','cancelled'].includes(kind)||typeof reason!=='string'||reason.length>64||!r||r.lease!==lease)throw Error('invalid settlement');
  if((r.turnId||null)!==turnId)throw Error('unexpected turn');
  if(r.state===kind&&r.reason===reason)return r;
  if(r.state!=='claimed'&&!(r.state==='uncertain'&&turnId))throw Error('not claimed');
  if(!turnId&&!(kind==='cancelled'&&r.cancelRequested&&reason==='before_dispatch'))throw Error('unverified settlement');
  return save(id,{...r,state:kind,reason,finished:Date.now()});
 }
 function reconcile(id,turnId,value){
  const r=get(id);
  if(!r||!r.turnId||r.turnId!==turnId)throw Error('unexpected turn');
  if(typeof value!=='string'||!value.trim()||Buffer.byteLength(value)>20000)throw Error('invalid result');
  if(r.state==='done'&&r.value===value)return r;
  if(!['claimed','uncertain'].includes(r.state))throw Error('not recoverable');
  return save(id,{...r,state:'done',value,finished:Date.now()});
 }
 function settle(id,lease,kind,value){
  if(!['done','uncertain'].includes(kind)||typeof value!=='string'||!value.trim()||Buffer.byteLength(value)>20000)throw Error('invalid result');
  const r=get(id);if(!r||r.lease!==lease)throw Error('invalid lease');
  if(r.state===kind&&r.value===value)return r;
  if(r.state!=='claimed')throw Error('not claimed');
  return save(id,{...r,state:kind,value,finished:Date.now()});
 }
 function recent(limit=15){return fs.readdirSync(dir,{withFileTypes:true}).filter(x=>x.isFile()&&/^[a-f0-9]{32}\.enc$/.test(x.name)).map(x=>({id:x.name.slice(0,-4),time:fs.statSync(path.join(dir,x.name)).mtimeMs})).sort((a,b)=>b.time-a.time).slice(0,limit).map(x=>get(x.id)).sort((a,b)=>a.created-b.created);}
 return {put,get,claim,settle,recordTurn,reconcile,recent,cancel,finish};
}
module.exports={openSpool};

