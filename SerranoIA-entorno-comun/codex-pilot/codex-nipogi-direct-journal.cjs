'use strict';
const fs=require('node:fs'),p=require('node:path'),{randomBytes}=require('node:crypto');
const idOk=s=>typeof s==='string'&&/^[a-f0-9]{32}$/.test(s);
const turnOk=s=>typeof s==='string'&&/^[A-Za-z0-9_-]{1,128}$/.test(s);
function openJournal(dir,{seal=require('./codex-enroll.cjs').protectFile,open=require('./codex-enroll.cjs').openFile}={}){
 fs.mkdirSync(dir,{recursive:true});
 function file(id){if(!idOk(id))throw Error('invalid job id');return p.join(dir,id+'.dpapi');}
 function load(id){
  let b;
  try{b=open(file(id));const a=JSON.parse(b.toString('utf8'));if(a.id!==id||!turnOk(a.threadId)||!['intent','ack'].includes(a.state)||(a.state==='ack'&&!turnOk(a.turnId)))throw Error('invalid journal');return a;}
  catch(e){if(e.code==='ENOENT')return null;throw e;}
  finally{b?.fill(0);}
 }
 function write(a){
  const dest=file(a.id), tmp=dest+'.'+randomBytes(8).toString('hex')+'.tmp', b=Buffer.from(JSON.stringify(a));
  try{seal(tmp,b);fs.renameSync(tmp,dest);}
  finally{b.fill(0);try{fs.unlinkSync(tmp);}catch(e){if(e.code!=='ENOENT')throw e;}}
  return a;
 }
 function intent(id,threadId){
  if(!turnOk(threadId))throw Error('invalid thread');
  const f=file(id), record={id,threadId,state:'intent'}, b=Buffer.from(JSON.stringify(record));
  try{seal(f,b);return record;}
  finally{b.fill(0);}
 }
 function ack(id,threadId,turnId){
  if(!turnOk(turnId))throw Error('invalid turn');
  const a=load(id);if(!a||a.threadId!==threadId)throw Error('no matching intent');
  if(a.state==='ack'){if(a.turnId!==turnId)throw Error('turn change forbidden');return a;}
  return write({...a,state:'ack',turnId});
 }
 return {load,intent,ack};
}
module.exports={openJournal};

