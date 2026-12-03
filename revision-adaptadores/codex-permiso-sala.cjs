'use strict';
const ID=/^[a-f0-9]{32}$/;
const APPROVAL=/^[a-f0-9]{48}$/;
const THREAD=/^[a-zA-Z0-9_-]{1,128}$/;

// Instancia privada compartida por el gateway y el trabajador local.
// No persistir funciones ni reconstituir permisos a partir de trabajos del disco.
function makeCodexGroupGate({threadId,max=16}={}) {
 if(typeof threadId!=='string'||!THREAD.test(threadId)||!Number.isSafeInteger(max)||max<1||max>64)
  throw new TypeError('Configuración del permiso Codex no válida');
 const waiting=new Map();
 return Object.freeze({
  register({jobId, rawText, delivery}) {
   if(typeof jobId!=='string'||!ID.test(jobId)||typeof rawText!=='string'||!rawText||rawText!==rawText.trim()
    ||Buffer.byteLength(rawText,'utf8')>4000||delivery?.destination!=='codex'
    ||typeof delivery.id!=='string'||!APPROVAL.test(delivery.id)||typeof delivery.claim!=='function'
    ||!delivery.signal||delivery.signal.aborted||waiting.has(jobId)||waiting.size>=max) return false;
   const entry={payload:JSON.stringify({message:rawText}),text:rawText,delivery};
   waiting.set(jobId,entry);
   delivery.signal.addEventListener('abort',()=>{if(waiting.get(jobId)===entry)waiting.delete(jobId);},{once:true});
   return true;
  },
  // Para trabajos del grupo exclusivamente. Llamar sin await justo antes de begin().
  consume({jobId,payload,workerThreadId}) {
   if(workerThreadId!==threadId) return false;
   const pending=waiting.get(jobId);
   if(!pending) return false;
   waiting.delete(jobId);
   if(pending.delivery.signal.aborted||payload!==pending.payload) return false;
   try { return pending.delivery.claim(pending.text)===true; } catch { return false; }
  },
  discard(jobId){waiting.delete(jobId);}
 });
}
module.exports={makeCodexGroupGate};
