'use strict';
// Lista cerrada. Esta instancia nunca arranca el gateway habitual, trabajadores ni cola.
const http=require('node:http');
const {isMainThread}=require('node:worker_threads');
const {createGroupPage}=require('./serrano-integrado/grupo-web.cjs');
const CONTENT_POLICY="default-src 'none'; script-src 'self'; style-src 'unsafe-inline'; connect-src 'self'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'";
const getGroup=/^\/grupo-jarvis(?:\/(?:estado|cliente\.js|[a-f0-9]{32}))?$/;
const escape=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
function createLocalGateway({answerLocal}={}){
 if(typeof answerLocal!=='function')throw Error('Falta el adaptador local.');
 const group=createGroupPage({timeoutMs:155000,adapters:{Ollama:async({id,text,signal})=>({
  id,agent:'Ollama',state:'responded',text:await answerLocal(text,signal)
 })}});
 let busy=false;
 const server=http.createServer(async(req,res)=>{
  res.setHeader('Cache-Control','no-store');
  res.setHeader('X-Content-Type-Options','nosniff');
  res.setHeader('Content-Security-Policy',CONTENT_POLICY);
  function json(status,body){res.writeHead(status,{'Content-Type':'application/json; charset=utf-8'});res.end(JSON.stringify(body));}
  const expected='127.0.0.1:'+server.address()?.port;
  if(req.socket.remoteAddress!=='127.0.0.1'||req.headers.host!==expected)return json(403,{error:'Solo acceso local.'});
  const origin='http://'+expected;
  if(req.headers['sec-fetch-site']==='cross-site'||(req.headers.origin!==undefined&&req.headers.origin!==origin))return json(403,{error:'Origen no autorizado.'});
  const {method,url}=req;
  if(method==='GET'&&url==='/'){res.writeHead(303,{Location:'/grupo-jarvis'});return res.end();}
  if((method==='GET'&&getGroup.test(url))||(method==='POST'&&url==='/grupo-jarvis')){
   const section=(r,title,html,code=200,options={})=>{
    r.writeHead(code,{'Content-Type':'text/html; charset=utf-8'});
    r.end('<!doctype html><html lang="es"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>'+escape(title)+'</title><style>'+(options.css||'')+'</style><h1>Piloto aislado · Qwen local</h1>'+html+(options.groupChat?'<script defer src="/grupo-jarvis/cliente.js"></script>':'')+'</html>');
   };
   try{await group(req,res,section,escape);}
   catch{if(!res.headersSent)json(500,{error:'El grupo no está disponible.'});else res.destroy();}
   return;
  }
  if(method!=='POST'||url!=='/puente/local')return json(404,{error:'Ruta no habilitada en la copia aislada.'});
  if(!/^application\/json(?:\s*;|$)/i.test(req.headers['content-type']||''))return json(415,{error:'Se requiere JSON.'});
  let text;
  try{
   let size=0;const chunks=[];
   for await(const chunk of req){size+=chunk.length;if(size>32768)return json(413,{error:'Solicitud demasiado grande.'});chunks.push(chunk);}
   const data=JSON.parse(Buffer.concat(chunks).toString('utf8'));
   if(!data||Object.keys(data).length!==1||typeof data.text!=='string'||!data.text.trim()||Buffer.byteLength(data.text,'utf8')>4000)throw Error('Texto inválido.');
   text=data.text;
  }catch{return json(400,{error:'Texto inválido.'});}
  if(busy)return json(429,{error:'Qwen está ocupado.'});
  busy=true;
  const controller=new AbortController();
  const onClose=()=>{if(!res.writableEnded)controller.abort();};
  res.once('close',onClose);
  try{
   const answer=await answerLocal(text,controller.signal);
   if(typeof answer!=='string'||!answer.trim())throw Error('Respuesta inválida.');
   if(!res.destroyed)return json(200,{answer});
  }catch{if(!res.destroyed)return json(502,{error:'Qwen local no devolvió respuesta.'});}
  finally{busy=false;res.removeListener('close',onClose);}
 });
 server.requestTimeout=30000;
 server.headersTimeout=10000;
 // El llamador recibe la instancia para cerrarla, pero no elige interfaz ni puerto.
 return Object.freeze({server,listen:()=>server.listen(0,'127.0.0.1')});
}
function start(){
 if(!isMainThread)throw Error('El piloto no se inicia en un trabajador.');
 // Único cliente real admitido: Qwen en Ollama sobre loopback, nunca el spool.
 const {ollama}=require('./bridge.cjs');
 const instance=createLocalGateway({answerLocal:ollama});
 instance.server.once('error',()=>{process.exitCode=1;console.error('No se pudo iniciar la copia local.');});
 instance.server.once('listening',()=>console.log('Piloto aislado: http://127.0.0.1:'+instance.server.address().port+'/'));
 return instance.listen();
}
module.exports={createLocalGateway,start};
