'use strict';
const fs=require('node:fs'),path=require('node:path');
const pending=new Set(['queued','claimed','uncertain']);
function ensureDrainedBeforeFirstActivation({folder,binding,spool}){
 const marker=path.join(folder,'local-codex-active-marker-v1.json');
 let found;try{found=JSON.parse(fs.readFileSync(marker,'utf8'));}catch(e){if(e.code!=='ENOENT')throw e;}
 if(found){if(found.schema!==1||found.threadId!==binding.threadId)throw Error('El marcador local no coincide con el hilo dedicado.');return;}
 const records=spool.recent(2000); // spool.put refuses records beyond this bound
 if(records.some(r=>pending.has(r.state)))throw Error('La cola Codex no está vacía; no se inicia el escritor local.');
 // The marker is written only while the prior writer is deliberately offline; rollback removes it.
 const temp=marker+'.new';
 const fd=fs.openSync(temp,'wx',0o600);try{fs.writeFileSync(fd,JSON.stringify({schema:1,threadId:binding.threadId})+'\n');fs.fsyncSync(fd);}finally{fs.closeSync(fd);}
 fs.renameSync(temp,marker);
}
module.exports={ensureDrainedBeforeFirstActivation};