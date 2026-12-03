'use strict';
const fs=require('node:fs/promises');
const path=require('node:path');
const {fixed,findReply}=require('./jarvis-slack-contract.cjs');
const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms));
function makeSlackApi(fetcher=globalThis.fetch){
 return async function api(endpoint,token,body){
  if(!['auth.test','chat.postMessage','conversations.replies'].includes(endpoint))throw Error('Ruta no admitida');
  const get=endpoint==='conversations.replies';
  const params=get?'?'+new URLSearchParams(body).toString():'';
  const res=await fetcher('https://slack.com/api/'+endpoint+params,{method:get?'GET':'POST',headers:{Authorization:'Bearer '+token,...(!get?{'Content-Type':'application/json; charset=utf-8'}:{})},...(!get?{body:JSON.stringify(body||{})}:{}),signal:AbortSignal.timeout(15000),redirect:'error'});
  if(res.status===429)return {ok:false,error:'ratelimited',retryAfter:Number(res.headers.get('Retry-After'))||60};
  if(!res.ok)throw Error('Slack no disponible');
  return res.json();
 };
}
function buildTransport({directory,userToken,botToken,api=makeSlackApi(),sleep=delay,clock=Date.now}){
 if(!directory||!/^xoxp-[A-Za-z0-9-]+$/.test(userToken||'')||!/^xoxb-[A-Za-z0-9-]+$/.test(botToken||''))throw TypeError('Configuración incompleta');
 return async function transport(packet,beforePost){
  const k=packet?.intent?.key;
  if(!/^[a-f0-9]{32}$/.test(k||'')||packet.post?.channel!==fixed.channel)throw Error('Destino o solicitud no válidos');
  const file=path.join(directory,k+'.intent.json');
  await fs.writeFile(file,JSON.stringify(packet.intent),{flag:'wx',mode:0o600});
  if(beforePost!==undefined && (typeof beforePost!=='function'||beforePost()!==true))throw Error('Envío cancelado antes de publicar');
  const sent=await api('chat.postMessage',userToken,packet.post);
  if(!sent?.ok||sent.channel!==fixed.channel||sent?.message?.user!==fixed.owner||!/^[0-9]{10,12}\.[0-9]{6}$/.test(sent.ts||''))throw Error('Envío no corroborado; no repetir');
  await fs.writeFile(path.join(directory,k+'.parent.json'),JSON.stringify({parentTs:sent.ts}),{flag:'wx',mode:0o600});
  const ends=clock()+170000;
  let next=6000;
  while(clock()<ends){
   await sleep(Math.min(next,Math.max(0,ends-clock())));
   if(clock()>=ends)break;
   let p;
   try{p=await api('conversations.replies',botToken,{channel:fixed.channel,ts:sent.ts,limit:'12'});}
   catch{next=12000;continue;}
   if(p?.error==='ratelimited'){next=Math.max(6000,(p.retryAfter||60)*1000);continue;}
   if(!p?.ok)throw Error('Slack no confirma la lectura');
   const answer=findReply(p,sent.ts,k);
   if(answer)return answer.text;
   next=9000;
  }
  throw Error('Sin respuesta corroborada; no repetir');
 };
}
module.exports={makeSlackApi,buildTransport};
