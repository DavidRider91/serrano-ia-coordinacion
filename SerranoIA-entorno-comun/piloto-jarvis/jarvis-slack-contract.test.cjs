'use strict';
const t=require('node:test');
const a=require('node:assert/strict');
const {fixed,prepare,isTrustedEvent,findReply}=require('./jarvis-slack-contract.cjs');
const key='a'.repeat(32), parent='1796124085.962789';
const {intent,post}=prepare('Hola <@U0OTHER> & adios',1000,key);
const evt={event_type:'message',team_id:fixed.team,channel_id:fixed.channel,author_user_id:fixed.owner,app_id:fixed.app,is_thread_reply:false,message_ts:parent,text_truncated:false,files_truncated:false,files:[],text:post.text};
t('Solo el canal privado recibe texto sin menciones activas, adjuntos ni previsualizaciones',()=>{
 a.equal(post.channel,fixed.channel);a.equal(post.mrkdwn,false);a.equal(post.unfurl_links,false);
 a.match(post.text,/&lt;@U0OTHER&gt; &amp;/);a.throws(()=>prepare('x'.repeat(2001)));
});
t('Rechaza cambios de canal, autor, aplicacion, texto, plazo o hilo',()=>{
 a.equal(isTrustedEvent(evt,intent,1500),true);
 for(const change of [{author_user_id:'U0OTHER'},{app_id:'AOTHER'},{channel_id:'COTHER'},{team_id:'TOTHER'},{thread_ts:parent},{is_thread_reply:true},{text:post.text+'!'},{files:[{}]},{text_truncated:true}]){
  a.equal(isTrustedEvent({...evt,...change},intent,1500),false);
 }
 a.equal(isTrustedEvent(evt,intent,602000),false);
 a.equal(isTrustedEvent(evt,{...intent,parentTs:'1796124085.963000'},1500),false);
});
t('Solo devuelve una respuesta autentica del hilo; no el padre, otro bot ni duplicados',()=>{
 const row={ts:'1796124125.072789',user:fixed.jarvis,thread_ts:parent,text:'SERRANOIA/1 '+key+' OK\nHola, David'};
 a.deepEqual(findReply({ok:true,messages:[{...row,user:fixed.owner},row]},parent,key),{text:'Hola, David',ts:row.ts});
 a.equal(findReply({ok:true,messages:[row,{...row,ts:'1796124125.072790'}]},parent,key),null);
 a.equal(findReply({ok:true,messages:[{...row,thread_ts:'1796124085.900000'}]},parent,key),null);
});
