'use strict';
const fs=require('node:fs');
const MAX=16*1024*1024;
const results=new Set(['en_cola','despachando','cancelado','entregado','no_enviado','sin_confirmar']);
function openSendJournal(file){
 let saved='';
 try{
  if(fs.statSync(file).size>=MAX)throw Error('Registro demasiado grande.');
  saved=fs.readFileSync(file,'utf8');
 }catch(e){if(e.code!=='ENOENT')throw e;}
 if(saved&&!saved.endsWith('\n'))throw Error('Registro incompleto.');
 const entries=saved.split('\n').filter(Boolean).map(line=>{
  const e=JSON.parse(line);
  if(!e||!Number.isFinite(Date.parse(e.time)))throw Error('Registro inválido.');
  if(e.control==='armed'||e.control==='cut'){
   if(e.permit!==undefined&&!/^(legacy-v1|[a-f0-9]{48})$/.test(e.permit))throw Error('Permiso inválido.');
   return e;
  }
  if(!/^[a-f0-9]{48}$/.test(e.id)||typeof e.requester!=='string'||!results.has(e.result))throw Error('Recibo inválido.');
  return e;
 });
 let bytes=Buffer.byteLength(saved);
 return {entries,append(entry){
  const line=JSON.stringify(entry)+'\n';
  const size=Buffer.byteLength(line);
  if(bytes+size>=MAX)throw Error('Registro lleno.');
  const fd=fs.openSync(file,'a',0o600);
  try{fs.writeFileSync(fd,line);fs.fsyncSync(fd);bytes+=size;}finally{fs.closeSync(fd);}
 }};
}
module.exports={openSendJournal};
