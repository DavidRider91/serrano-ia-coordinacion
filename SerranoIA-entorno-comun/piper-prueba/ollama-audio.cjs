'use strict';
const {makeVoice}=require('./piper-local.cjs');
function makeAudio({lookup,voice,settings}={}) {
 if(typeof lookup!=='function') throw Error('Se requiere búsqueda autenticada de respuestas');
 const speak=voice||makeVoice(settings);
 return async function audioFor({ownerId,replyId}={}) {
   const empty=code=>({code,headers:{'Cache-Control':'no-store'},body:null});
   if(typeof ownerId!=='string'||!ownerId) return empty(401);
   if(typeof replyId!=='string'||!/^[a-zA-Z0-9_-]{1,80}$/.test(replyId)) return empty(404);
   const item=await lookup(ownerId,replyId);
   if(!item||item.ownerId!==ownerId||item.id!==replyId||item.agent!=='Ollama'||typeof item.text!=='string'||!item.text.trim()) return empty(404);
   if(item.text.replace(/[\x00-\x1f\x7f]+/g,' ').trim().length>500)return empty(422);
   try {
     const out=await speak(item.text);
     return {code:200,headers:{'Content-Type':'audio/wav','Content-Length':String(out.audio.length),'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'},body:out.audio};
   } catch { return empty(503); }
 };
}
module.exports={makeAudio};
