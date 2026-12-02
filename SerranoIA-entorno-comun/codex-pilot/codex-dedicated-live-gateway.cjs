'use strict';
const path=require('node:path'),{createHmac,randomBytes}=require('node:crypto');
const {openSpool}=require('./codex-dedicated-spool.cjs'),{createWorkerServer}=require('./codex-dedicated-http.cjs'),{render}=require('./codex-ipad-live-composer.cjs'),{openFile}=require('./codex-enroll.cjs');
const threadId='00000000-0000-4000-8000-000000000001',host='192.0.2.10',peer='192.0.2.10',port=12786,base='/sesion/codex';
const folder=path.join(__dirname,'pilot-enrollment-v2'), textTypes=new Set(['txt','md','csv','json']);
const html={'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store, no-cache, must-revalidate','Pragma':'no-cache','Expires':'0','Referrer-Policy':'same-origin','Content-Security-Policy':"default-src 'none'; style-src 'unsafe-inline'; script-src 'self'; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'",'X-Content-Type-Options':'nosniff'};
const pollScript=require('node:fs').readFileSync(path.join(__dirname,'codex-ipad-live-client.js'));
const jsonHeaders={'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store, no-cache, must-revalidate','Pragma':'no-cache','Expires':'0','X-Content-Type-Options':'nosniff','Cross-Origin-Resource-Policy':'same-origin'};
const reStatus=/^\/sesion\/codex\/estado\/(actual|[a-f0-9]{32})$/;
const reCancel=/^\/sesion\/codex\/cancelar\/([a-f0-9]{32})$/;
function match(method,url){return method==='GET'&&([base,base+'/herramientas',base+'/actualizar.js'].includes(url)||reStatus.test(url))||method==='POST'&&(url===base+'/enviar'||reCancel.test(url));}
function createPage({spool,lastSeen,now=Date.now,isolateUncertain=false}){
 const issued=new Map(),cancelTokens=new Map();
 function csrfCancel(id){
  const at=now();
  for(const [key,item] of cancelTokens)if(at-item.at>120000)cancelTokens.delete(key);
  let item=cancelTokens.get(id);
  if(!item){if(cancelTokens.size>=100)cancelTokens.delete(cancelTokens.keys().next().value);item={value:randomBytes(24).toString('hex'),at};cancelTokens.set(id,item);}
  return item.value;
 }
 function issue(){
  for(const [n,t] of issued)if(now()-t>20*60*1000)issued.delete(n);
  if(issued.size>=100)issued.delete(issued.keys().next().value);
  const nonce=randomBytes(24).toString('hex');
  issued.set(nonce,now());return nonce;
 }
 const isUp=()=>lastSeen()>0&&now()-lastSeen()<12000&&now()>=lastSeen();
 return async (req,res)=>{
  function reply(code,args={}){const seen=lastSeen();res.writeHead(code,html);res.end(render({status:isUp()?'online':'offline',lastSeen:seen,now:now(),...args}));}
  const cancelPath=req.method==='POST'&&reCancel.exec(req.url);
  const statusPath=req.method==='GET'&&reStatus.exec(req.url);
  if(req.method==='GET'&&req.url===base+'/actualizar.js'){
   res.writeHead(200,{...jsonHeaders,'Content-Type':'application/javascript; charset=utf-8'});return res.end(pollScript);
  }
  if(statusPath||cancelPath){
   const send=(code,data)=>{res.writeHead(code,jsonHeaders);return res.end(JSON.stringify(data));};
   try{
    const id=(statusPath||cancelPath)[1],current=id==='actual', active=spool.recent(15).find(r=>(['queued','claimed'].includes(r.state)||(!isolateUncertain&&r.state==='uncertain')));
    let job=current?(active||(isolateUncertain?spool.recent(15).findLast(r=>r.state==='uncertain'):null)):spool.get(id);
    if(!current&&!job)return send(404,{error:'unknown',notice:'No se encuentra el mensaje.'});
    if(cancelPath){
     if(!/^application\/x-www-form-urlencoded(?:;\s*charset=UTF-8)?$/i.test(String(req.headers['content-type']||'')))return send(415,{error:'media',notice:'Formato de cancelación inválido.'});
     let raw='',size=0;for await(const chunk of req){size+=chunk.length;if(size>96)return send(413,{error:'size',notice:'Solicitud demasiado grande.'});raw+=chunk;}
     const item=cancelTokens.get(id);
     const supplied=/^nonce=([a-f0-9]{48})$/.exec(raw);
     if(!supplied||!item||now()-item.at>120000||item.value!==supplied[1])return send(403,{error:'nonce',notice:'La autorización de cancelación caducó; vuelve a intentarlo.'});
     if(job.state==='claimed'&&!job.supportsCancellation)return send(409,{error:'cancel_unavailable',notice:'El trabajador activo no confirma soporte de cancelacion.'});
     job=spool.cancel(id);
    }
    const online=isUp(),state=job?.state==='claimed'&&job.cancelRequested?'cancel_requested':job?.state||'idle';
    const canCancel=state==='queued'||(state==='claimed'&&job.supportsCancellation===true);
    const phase=({queued:'thinking',claimed:job?.turnId?'executing':'thinking',cancel_requested:'cancelling',done:'completed',uncertain:'error',failed:'error',cancelled:'cancelled'})[state]||'idle';
    const notices={
     done:'Respuesta recibida.', uncertain:'No se pudo verificar el resultado. No se reenviará automáticamente.',
     failed:({codex_failed:'Codex no pudo completar el turno.',no_answer:'Codex terminó sin una respuesta utilizable.',result_too_large:'La respuesta de Codex supera el tamaño admitido.'})[job?.reason]||'Codex no pudo responder. No se ha reenviado.',
     cancelled:'Mensaje cancelado.',cancel_requested:'Cancelación solicitada. Esperando confirmación de Codex.',
     queued:'En cola para Codex.',claimed:'Esperando respuesta de Codex.'
    };
    const data={id:job?.id||'',state,phase,online,canCancel,cancelNonce:canCancel?csrfCancel(job.id):'',nonce:online&&!active?issue():'',notice:notices[state]||(online?'Puedes escribir a Codex.':'Esperando conexión con Codex.')};
    if(job?.turnId)data.turnId=job.turnId;
    if(state==='done')data.answer=job.value;
    return send(200,data);
   }catch{return send(503,{error:'unavailable',notice:'No se pudo comprobar el estado de Codex.'});}
  }
  const jobs=spool.recent(15);
  const unresolved=jobs.find(r=>(['queued','claimed'].includes(r.state)||(!isolateUncertain&&r.state==='uncertain')));
  if(req.method==='GET'){
   const turns=jobs.flatMap(j=>{let q=j.prompt;try{q=JSON.parse(q).message;}catch{}return [{role:'user',text:q},...(j.state==='done'?[{role:'assistant',text:j.value}]:[])];});
   const notice=unresolved?.state==='uncertain'?'Un mensaje necesita revisión y no se reenviará automáticamente.':unresolved?'Esperando respuesta de Codex…':'';
   return reply(200,{view:req.url.endsWith('/herramientas')?'tools':'chat',turns,nonce:isUp()&&!unresolved?issue():'',notice,pendingId:unresolved&&unresolved.state!=='uncertain'?unresolved.id:'',canAttach:true,tools:[]});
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
  if(prior?.prompt===payload){res.writeHead(303,{Location:base,'Cache-Control':'no-store, no-cache, must-revalidate','Pragma':'no-cache','Expires':'0'});return res.end();}
  if(prior||spool.recent(15).some(r=>(['queued','claimed'].includes(r.state)||(!isolateUncertain&&r.state==='uncertain'))))return reply(409,{notice:'Ya hay un mensaje pendiente. No se ha duplicado.'});
  spool.put(id,payload);res.writeHead(303,{Location:base,'Cache-Control':'no-store, no-cache, must-revalidate','Pragma':'no-cache','Expires':'0'});return res.end();
 };
}
function secrets(){
 const k=openFile(path.join(folder,'server-secrets.dpapi'));
 try{if(k.length!==64)throw Error('credential size');return {token:createHmac('sha256',k.subarray(0,32)).update('serrano/codex/dedicated/v1').digest('hex'),key:createHmac('sha256',k.subarray(32)).update('serrano/codex/dedicated/spool/v1').digest()};}
 finally{k.fill(0);}
}
function start(){
 const {readBinding}=require('./codex-nipogi-binding.cjs');
 const binding=readBinding(folder);
 const secretsFromDPAPI=secrets();
 const {key}=secretsFromDPAPI, token=binding?randomBytes(32).toString('hex'):secretsFromDPAPI.token;
 const listenHost=binding?'127.0.0.1':host, authorizedPeer=binding?'127.0.0.1':peer;
 const spool=openSpool(path.join(folder,'direct-spool-v1'),key);
 // A local and a legacy worker must not be handed a leased job from another thread.
 // The switch requires an already-drained queue; fail closed if an operator omitted it.
 if(binding)require('./codex-nipogi-cutover.cjs').ensureDrainedBeforeFirstActivation({folder,binding,spool});
 let fresh=0,local;
 const worker=createWorkerServer({spool,workerToken:token,peer:authorizedPeer,hostHeader:listenHost+':'+port,threadId:binding?binding.threadId:threadId,isolateUncertain:!!binding,onActivity:()=>{fresh=Date.now();}});
 const page=createPage({spool,lastSeen:()=>fresh,isolateUncertain:!!binding});
 worker.on('error',()=>{fresh=0;local?.stop();console.error('Codex dedicado: escucha no disponible.');});
 worker.once('close',()=>{fresh=0;local?.stop();});
 worker.listen({port,host:listenHost,exclusive:true},()=>{
  if(binding){
   try{local=require('./codex-nipogi-local-worker.cjs').startLocalWorker({binding,token,port,folder});local.done.catch(()=>{fresh=0;console.error('Codex NiPoGi: trabajador detenido.');});}
   catch{fresh=0;console.error('Codex NiPoGi: no se pudo iniciar el trabajador.');}
  }
  console.log(binding?'LOCAL_CODEX_NIPOGI_LOOPBACK_LISTENING':'DEDICATED_CODEX_WORKER_LISTENING');
 });
 return {page,match,isOnline:()=>fresh>0&&Date.now()-fresh<12000};
}
if(require.main===module){
 if(process.argv[2]!=='--check')throw Error('solo precomprobacion');
 const k=secrets();k.key.fill(0);console.log('DEDICATED_SERVER_CONFIG_OK');
}
module.exports={match,start,createPage,threadId};
