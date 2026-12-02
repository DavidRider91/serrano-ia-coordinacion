'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {spawnSync}=require('node:child_process');
const ids=/^[a-f0-9]{48}$/;
function dpapiKey(keyPath){
 const script=[
  "$ErrorActionPreference='Stop'; Add-Type -AssemblyName System.Security;",
  "$p=$env:SERRANO_HISTORY_KEY_PATH; if(-not $p){throw 'No key path'};",
  "$scope=[Security.Cryptography.DataProtectionScope]::CurrentUser;",
  "if(-not [IO.File]::Exists($p)){",
  "$k=New-Object byte[] 32; $rng=[Security.Cryptography.RandomNumberGenerator]::Create(); $rng.GetBytes($k); $rng.Dispose();",
  "$blob=[Security.Cryptography.ProtectedData]::Protect($k,$null,$scope); $tmp=$p+'.'+[Guid]::NewGuid().ToString('N');",
  "try{ [IO.File]::WriteAllBytes($tmp,$blob); [IO.File]::Move($tmp,$p) } finally { if([IO.File]::Exists($tmp)){[IO.File]::Delete($tmp)}; [Array]::Clear($k,0,$k.Length) }",
  "}; $plain=[Security.Cryptography.ProtectedData]::Unprotect([IO.File]::ReadAllBytes($p),$null,$scope);",
  "[Console]::Write([Convert]::ToBase64String($plain)); [Array]::Clear($plain,0,$plain.Length);"
 ].join('\n');
 const r=spawnSync('powershell.exe',['-NoProfile','-NonInteractive','-EncodedCommand',Buffer.from(script,'utf16le').toString('base64')],{windowsHide:true,timeout:15000,encoding:'utf8',env:{...process.env,SERRANO_HISTORY_KEY_PATH:keyPath}});
 if(r.status!==0)throw Error('Windows no pudo abrir la clave local protegida.');
 const key=Buffer.from(r.stdout.trim(),'base64');
 if(key.length!==32)throw Error('La clave local no es válida.');
 return key;
}
function openHistory(data, key){
 if(!Buffer.isBuffer(key)||key.length!==32)throw Error('Clave no válida');
 fs.mkdirSync(data,{recursive:true});
 function f(id){if(!ids.test(id))throw Error('Identificador de conversación inválido');return path.join(data,id+'.enc');}
 function read(id){
  let v; try {v=fs.readFileSync(f(id));} catch(e){if(e.code==='ENOENT')return null;throw e;}
  if(v.length<32||v.length>512*1024||v.toString('ascii',0,4)!=='SIA1')throw Error('Historial dañado');
  const d=crypto.createDecipheriv('aes-256-gcm',key,v.subarray(4,16));
  d.setAAD(Buffer.from('serrano-12785:'+id));d.setAuthTag(v.subarray(16,32));
  return JSON.parse(Buffer.concat([d.update(v.subarray(32)),d.final()]));
 }
 function save(id,turns){
  const disk=f(id);
  if(!fs.existsSync(disk)&&fs.readdirSync(data).filter(x=>/^[a-f0-9]{48}\.enc$/.test(x)).length>=100)throw Error('Límite de 100 conversaciones.');
  const safe=turns.slice(-100).map(({q,a,attachment})=>({q:String(q).slice(0,2000),a:String(a).slice(0,8000),...(attachment&&ids.test(attachment.id)?{attachment:{id:attachment.id,name:String(attachment.name).slice(0,100)}}:{})}));
  const nonce=crypto.randomBytes(12),e=crypto.createCipheriv('aes-256-gcm',key,nonce);
  e.setAAD(Buffer.from('serrano-12785:'+id));
  const payload=Buffer.from(JSON.stringify({updated:Date.now(),turns:safe}));
  if(payload.length>500*1024)throw Error('Historial demasiado grande.');
  const enc=Buffer.concat([e.update(payload),e.final()]), tmp=disk+'.'+crypto.randomUUID()+'.tmp';
  try{fs.writeFileSync(tmp,Buffer.concat([Buffer.from('SIA1'),nonce,e.getAuthTag(),enc]),{flag:'wx'});fs.renameSync(tmp,disk);}finally{if(fs.existsSync(tmp))fs.unlinkSync(tmp);}
 }
 function list(){
  return fs.readdirSync(data).filter(x=>/^[a-f0-9]{48}\.enc$/.test(x)).map(x=>x.slice(0,-4)).map(id=>{try{const r=read(id);return {id,updated:r.updated,title:r.turns[0]?.q?.slice(0,90)||'Conversación'};}catch{return null;}}).filter(Boolean).sort((a,b)=>b.updated-a.updated);
 }
 const attRoot=path.join(data,'attachments');
 function att(chat,id){if(!ids.test(chat)||!ids.test(id))throw Error('Adjunto inválido');return path.join(attRoot,id+'.enc');}
 function addAttachment(chat,{bytes,name,extension}){
   if(!Buffer.isBuffer(bytes)||bytes.length<1||bytes.length>2*1024*1024||!['png','jpg','txt','md','csv'].includes(extension))throw Error('Adjunto inválido');
   fs.mkdirSync(attRoot,{recursive:true});
   if(fs.readdirSync(attRoot).filter(i=>/^[a-f0-9]{48}\.enc$/.test(i)).length>=200)throw Error('Límite local de adjuntos.');
   const id=crypto.randomBytes(24).toString('hex'),file=att(chat,id),tmp=file+'.tmp';
   const label=String(name||'adjunto').replace(/[\u0000-\u001f\u007f\\/]/g,'_').slice(-100);
   const meta=Buffer.from(JSON.stringify({name:label,ext:extension}));const n=Buffer.alloc(2);n.writeUInt16BE(meta.length);
   const iv=crypto.randomBytes(12), enc=crypto.createCipheriv('aes-256-gcm',key,iv);enc.setAAD(Buffer.from('serrano-12785:attachment:'+chat+':'+id));
   const cipher=Buffer.concat([enc.update(n),enc.update(meta),enc.update(bytes),enc.final()]);
   try{fs.writeFileSync(tmp,Buffer.concat([Buffer.from('SAA1'),iv,enc.getAuthTag(),cipher]),{flag:'wx'});fs.renameSync(tmp,file);}finally{if(fs.existsSync(tmp))fs.unlinkSync(tmp);}
   return {id,name:label};
 }
 function getAttachment(chat,id){
   const hit=read(chat)?.turns.some(x=>x.attachment?.id===id);if(!hit)return null;
   const file=att(chat,id); const st=fs.lstatSync(file);if(!st.isFile()||st.isSymbolicLink()||st.size>2*1024*1024+1024)throw Error('Adjunto no válido');
   const b=fs.readFileSync(file);if(b.toString('ascii',0,4)!=='SAA1')throw Error('Adjunto no válido');
   const d=crypto.createDecipheriv('aes-256-gcm',key,b.subarray(4,16));d.setAAD(Buffer.from('serrano-12785:attachment:'+chat+':'+id));d.setAuthTag(b.subarray(16,32));
   const raw=Buffer.concat([d.update(b.subarray(32)),d.final()]), len=raw.readUInt16BE(0);
   const meta=JSON.parse(raw.subarray(2,2+len));if(!['png','jpg','txt','md','csv'].includes(meta.ext))throw Error('Tipo inválido');
   return {name:meta.name,ext:meta.ext,bytes:raw.subarray(2+len)};
 }
 function removePendingAttachment(chat,id){if(read(chat)?.turns.some(x=>x.attachment?.id===id))return;const p=att(chat,id);if(fs.existsSync(p))fs.unlinkSync(p);}
 return {read,save,list,addAttachment,getAttachment,removePendingAttachment};
}
function windowsHistory(){
 const root=path.join(process.env.LOCALAPPDATA,'SerranoIA-12785');
 const keys=path.join(root,'private');fs.mkdirSync(keys,{recursive:true});
 return openHistory(path.join(root,'history'),dpapiKey(path.join(keys,'history-key.dpapi')));
}
module.exports={openHistory,windowsHistory,dpapiKey};
