'use strict';
const path=require('node:path'),{createHmac,randomBytes}=require('node:crypto');
const {openSpool}=require('./codex-dedicated-spool.cjs'),{createWorkerServer}=require('./codex-dedicated-http.cjs'),{render}=require('./codex-ipad-composer.cjs'),{openFile}=require('./codex-enroll.cjs');
const threadId='00000000-0000-4000-8000-000000000001',host='192.0.2.10',peer='192.0.2.10',port=12786,base='/sesion/codex';
const folder=path.join(__dirname,'pilot-enrollment-v2'), textTypes=new Set(['txt','md','csv','json']);
const html={'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store','Referrer-Policy':'same-origin','Content-Security-Policy':"default-src 'none'; style-src 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'",'X-Content-Type-Options':'nosniff'};
function match(method,url){return method==='GET'&&[base,base+'/herramientas'].includes(url)||method==='POST'&&url===base+'/enviar';}
function createPage({spool,lastSeen,now=Date.now}){
 const issued=new Map();
 function issue(){
  for(const [n,t] of issued)if(now()-t>20*60*1000)issued.delete(n);
  if(issued.size>=100)issued.delete(issued.keys().next().value);
  const nonce=randomBytes(24).toString('hex');
  issued.set(nonce,now());return nonce;
 }
 const isUp=()=>lastSeen()>0&&now()-lastSeen()<12000&&now()>=lastSeen();
 return async (req,res)=>{
  function reply(code,args={}){const seen=lastSeen();res.writeHead(code,html);res.end(render({status:isUp()?'online':'offline',lastSeen:seen,now:now(),...args}));}
  const jobs=spool.recent(15);
  const unresolved=jobs.find(r=>['queued','claimed','uncertain'].includes(r.state));
  if(req.method==='GET'){
   const turns=jobs.flatMap(j=>{let q=j.prompt;try{q=JSON.parse(q).message;}catch{}return [{role:'user',text:q},...(j.state==='done'?[{role:'assistant',text:j.value}]:[])];});
   const notice=unresolved?.state==='uncertain'?'Un mensaje necesita revisión y no se reenviará automáticamente.':unresolved?'Mensaje pendiente. Recarga esta página para comprobar la respuesta.':'';
   return reply(200,{view:req.url.endsWith('/herramientas')?'tools':'chat',turns,nonce:isUp()&&!unresolved?issue():'',notice,canAttach:true,tools:[]});
  }
  if(!isUp())return reply(503,{notice:'El Lenovo no está disponible. No se ha enviado nada.'});
  const type=String(req.headers['content-type']||'');
  if(!/^multipart\/form-data;\s*boundary=[a-z0-9'-]{1,70}$/i.test(type))return reply(415,{notice:'Formato no admitido.'});
  let size=0;const chunks=[];
  for await(const b of req){size+=b.length;if(size>20000)return reply(413,{notice:'El formulario es demasiado grande.'});chunks.push(b);}
  let form;try{form=await new Response(Buffer.concat(chunks),{headers:{'content-type':type}}).formData();}catch{return reply(400,{notice:'No se pudo leer el formulario.'});}
  const nonce=form.get('nonce'),message=String(form.get('texto')||'').trim();
  const at=issued.get(nonce);
  if(!at||now()-at>20*60*1000||form.getAll('nonce').length!==1||form.getAll('texto').length!==1||form.getAll('adjunto').length>1||!message||Buffer.byteLength(message)>4000)return reply(409,{notice:'El formulario caducó o el mensaje es demasiado largo. Vuelve a Codex.'});
  const obj={message};
  const f=form.get('adjunto');
  if(f&&typeof f==='object'&&f.size){
   const ext=f.name.split('.').at(-1)?.toLowerCase();
   if(!textTypes.has(ext)||f.size>2300)return reply(415,{notice:'En esta versión, adjunta un TXT, MD, CSV o JSON de hasta 2,3 KB.'});
   try{const t=new TextDecoder('utf-8',{fatal:true}).decode(await f.arrayBuffer());if(t.includes('\0'))throw Error('binary');obj.attachment={filename:f.name.replace(/[^a-zA-Z0-9._ -]/g,'_').slice(0,100),content:t};}
   catch{return reply(415,{notice:'El adjunto debe ser texto UTF-8 válido.'});}
  }
  const id=nonce.slice(0,32), payload=JSON.stringify(obj);
  if(Buffer.byteLength(payload)>7900)return reply(413,{notice:'El mensaje y el adjunto son demasiado grandes juntos.'});
  if(!isUp())return reply(503,{notice:'El Lenovo se desconectó. No se ha enviado nada.'});
  const prior=spool.get(id);
  if(prior?.prompt===payload){res.writeHead(303,{Location:base,'Cache-Control':'no-store'});return res.end();}
  if(prior||spool.recent(15).some(r=>['queued','claimed','uncertain'].includes(r.state)))return reply(409,{notice:'Ya hay un mensaje pendiente. No se ha duplicado.'});
  spool.put(id,payload);res.writeHead(303,{Location:base,'Cache-Control':'no-store'});return res.end();
 };
}
function secrets(){
 const k=openFile(path.join(folder,'server-secrets.dpapi'));
 try{if(k.length!==64)throw Error('credential size');return {token:createHmac('sha256',k.subarray(0,32)).update('serrano/codex/dedicated/v1').digest('hex'),key:createHmac('sha256',k.subarray(32)).update('serrano/codex/dedicated/spool/v1').digest()};}
 finally{k.fill(0);}
}
function start(){
 const {token,key}=secrets();
 const spool=openSpool(path.join(folder,'direct-spool-v1'),key);
 let fresh=0;
 const worker=createWorkerServer({spool,workerToken:token,peer,hostHeader:host+':'+port,threadId,onActivity:()=>{fresh=Date.now();}});
 const page=createPage({spool,lastSeen:()=>fresh});
 worker.on('error',()=>{fresh=0;console.error('Codex dedicado: escucha no disponible.');});
 worker.listen({port,host,exclusive:true},()=>console.log('DEDICATED_CODEX_WORKER_LISTENING'));
 return {page,match,isOnline:()=>fresh>0&&Date.now()-fresh<12000};
}
if(require.main===module){
 if(process.argv[2]!=='--check')throw Error('solo precomprobacion');
 const k=secrets();k.key.fill(0);console.log('DEDICATED_SERVER_CONFIG_OK');
}
module.exports={match,start,createPage,threadId};
