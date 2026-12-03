'use strict';
const {createHash,randomBytes}=require('node:crypto');
const fixed=Object.freeze({channel:'00000000-0000-4000-8000-000000000001',team:'00000000-0000-4000-8000-000000000001',owner:'00000000-0000-4000-8000-000000000001',app:'A0CNZFXR9LY',jarvis:'00000000-0000-4000-8000-000000000001'});
const ts=v=>typeof v==='string' && /^\d{10,12}\.\d{6}$/.test(v);
const id=v=>typeof v==='string' && /^[a-f0-9]{32}$/.test(v);
const sha=s=>createHash('sha256').update(s,'utf8').digest('hex');
function prepare(raw,now=Date.now(),key=randomBytes(16).toString('hex')){
 if(typeof raw!=='string'||!id(key)||!Number.isSafeInteger(now))throw TypeError('Solicitud no valida');
 const text=raw.trim();
 if(!text||Buffer.byteLength(text,'utf8')>2000||/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(text))throw RangeError('Escribe entre 1 y 2000 bytes de texto');
 const escaped=text.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
 const wire='SERRANOIA/1 '+key+'\n'+escaped;
 return {intent:{key,wireHash:sha(wire),createdAt:now},post:{channel:fixed.channel,text:wire,mrkdwn:false,link_names:false,unfurl_links:false,unfurl_media:false}};
}
function isTrustedEvent(e,intent,now=Date.now()){
 if(!e||!intent||!id(intent.key)||!Number.isSafeInteger(intent.createdAt)||now-intent.createdAt<0||now-intent.createdAt>10*60000)return false;
 return e.event_type==='message' && e.subtype==null && e.team_id===fixed.team && e.channel_id===fixed.channel &&
  e.author_user_id===fixed.owner && e.app_id===fixed.app && e.is_thread_reply===false && e.thread_ts==null &&
  ts(e.message_ts) && (!intent.parentTs || e.message_ts===intent.parentTs) && e.text_truncated===false &&
  e.files_truncated===false && Array.isArray(e.files) && e.files.length===0 &&
  typeof e.text==='string' && e.text.startsWith('SERRANOIA/1 '+intent.key+'\n') && sha(e.text)===intent.wireHash;
}
function findReply(page,parent,key){
 if(!ts(parent)||!id(key)||!page||page.ok!==true||!Array.isArray(page.messages))return null;
 const prefix='SERRANOIA/1 '+key+' OK';
 const rows=page.messages.filter(r=>r&&r.thread_ts===parent&&r.user===fixed.jarvis&&ts(r.ts)&&r.ts!==parent&&typeof r.text==='string'&&r.text.startsWith(prefix)&&/^[ \n]/.test(r.text.slice(prefix.length)));
 if(rows.length!==1)return null;
 const text=rows[0].text.slice(prefix.length+1).trim();
 return text&&Buffer.byteLength(text,'utf8')<=6000?{text,ts:rows[0].ts}:null;
}
module.exports={fixed,prepare,isTrustedEvent,findReply};
