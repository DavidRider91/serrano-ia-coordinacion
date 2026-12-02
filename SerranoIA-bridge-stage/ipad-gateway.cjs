// Comprueba los argumentos antes de cargar cualquier conector habitual.
if(require.main===module){
 const args=process.argv.slice(2);
 if(args.length){
  if(args.length===1&&args[0]==='--solo-local'){
   require('./ipad-gateway-solo-local.cjs').start();
   return;
  }
  process.exitCode=2;
  console.error('Argumentos no reconocidos. Para pruebas: node iniciar-solo-local.cjs');
  return;
 }
}
const http=require('node:http');
const https=require('node:https');
const fs=require('node:fs');
const path=require('node:path');
const {createHash,randomBytes,timingSafeEqual}=require('node:crypto');
const {makeServer,ollama}=require('./bridge.cjs');
const codex=require('../SerranoIA-entorno-comun/codex-pilot/codex-ipad-pilot.cjs');
const codexHandler=codex.makeHandler();
const permanent=require('../SerranoIA-entorno-comun/codex-pilot/codex-dedicated-live-gateway.cjs');
const newPilot=require('../SerranoIA-entorno-comun/codex-pilot/codex-ipad-pilot-03.cjs');
const pilot03Handler=newPilot.makeHandler();
const newRoute=(method,url)=>(method==='GET'&&url===newPilot.URL)||(method==='POST'&&url===newPilot.SUBMIT);
const codexRoute=(method,url)=>(method==='GET'&&url===codex.URL)||(method==='POST'&&url===codex.SUBMIT);
const match=(a,b)=>a.length===b.length&&timingSafeEqual(a,b);

const groupRoute=(method,route)=>(method==='GET'&&['/grupo-jarvis/estado','/grupo-jarvis/cliente.js'].includes(route))||((method==='GET'||method==='POST')&&route==='/grupo-jarvis')||(method==='GET'&&/^\/grupo-jarvis\/[a-f0-9]{32}$/.test(route));
const nativeRoute=(method,route)=>groupRoute(method,route)||
 (method==='GET' && (['/historial','/destinos','/herramientas','/cliente.js'].includes(route)||/^\/ollama-audio\/[a-f0-9]{48}-[a-f0-9]{24}$/.test(route)||/^\/adjunto\/[a-f0-9]{48}\/[a-f0-9]{48}$/.test(route)||/^\/sesion\/(codex|jarvis|equipo|chatgpt|work)$/.test(route)||/^\/(?:sesion\/ollama)?\?chat=[0-9a-f]{48}$/.test(route)||route==='/sesion/ollama'||/^(?:\/(?:\?formulario=caducado|\?consulta=ocupada)?|\/estado\/[a-f0-9]{48})$/.test(route))) ||
 (method==='POST' && (route==='/consultar'||route==='/historial/buscar'));
function proxyNative(req,res,error,upstreamPort=12780,privateKey){
 const h={host:'127.0.0.1:'+upstreamPort}; if(groupRoute(req.method,req.url)&&req.headers.accept==='application/json')h.accept='application/json'; if(privateKey)h['x-serrano-proxy']=privateKey;
 if(req.method==='POST'){
   for(const k of ['content-type','content-length','sec-fetch-site']) if(req.headers[k])h[k]=req.headers[k];
   if(req.headers.origin)h.origin='http://'+h.host;
 }
 const forward=http.request({hostname:'127.0.0.1',port:upstreamPort,path:req.url,method:req.method,headers:h,timeout:250000},up=>{
   const out={...up.headers,'cache-control':'no-store, no-cache, must-revalidate'};
   if(out.location&&!/^\/(?:estado\/[a-f0-9]{48}|grupo-jarvis\/[a-f0-9]{32}|\?(?:formulario=caducado|consulta=ocupada))$/.test(out.location)){up.resume();return error(502,'Redirección no permitida.');}
   for(const k of ['connection','keep-alive','transfer-encoding'])delete out[k];
   res.writeHead(up.statusCode||502,out);up.pipe(res);
 });
 forward.on('timeout',()=>forward.destroy());
 forward.on('error',()=>{if(!res.headersSent)error(502,'El chat del NiPoGi no responde.');else res.destroy();});
 req.on('aborted',()=>forward.destroy());req.on('error',()=>forward.destroy());req.pipe(forward);
}

const profilePath='/perfil-ipad.mobileconfig', profileBytes=Buffer.from('PD94bWwgdmVyc2lvbj0iMS4wIiBlbmNvZGluZz0iVVRGLTgiPz4KPCFET0NUWVBFIHBsaXN0IFBVQkxJQyAiLS8vQXBwbGUvL0RURCBQTElTVCAxLjAvL0VOIiAiaHR0cDovL3d3dy5hcHBsZS5jb20vRFREcy9Qcm9wZXJ0eUxpc3QtMS4wLmR0ZCI+CjxwbGlzdCB2ZXJzaW9uPSIxLjAiPjxkaWN0PgogIDxrZXk+UGF5bG9hZFR5cGU8L2tleT48c3RyaW5nPkNvbmZpZ3VyYXRpb248L3N0cmluZz4KICA8a2V5PlBheWxvYWRWZXJzaW9uPC9rZXk+PGludGVnZXI+MTwvaW50ZWdlcj4KICA8a2V5PlBheWxvYWRJZGVudGlmaWVyPC9rZXk+PHN0cmluZz5lcy5zZXJyYW5vaWEuaXBhZC5sb2NhbDwvc3RyaW5nPgogIDxrZXk+UGF5bG9hZFVVSUQ8L2tleT48c3RyaW5nPjY2MkJBQUIwLTNFOEYtNEYzOC05NDRCLUFGMjBBOEI0RjQ2RDwvc3RyaW5nPgogIDxrZXk+UGF5bG9hZERpc3BsYXlOYW1lPC9rZXk+PHN0cmluZz5TZXJyYW5vIElBPC9zdHJpbmc+CiAgPGtleT5QYXlsb2FkRGVzY3JpcHRpb248L2tleT48c3RyaW5nPkluc3RhbGEgc29sbyB1biBpY29ubyB3ZWIgbG9jYWwgeSBlbGltaW5hYmxlIHBhcmEgU2VycmFubyBJQS48L3N0cmluZz4KICA8a2V5PlBheWxvYWRSZW1vdmFsRGlzYWxsb3dlZDwva2V5PjxmYWxzZS8+CiAgPGtleT5QYXlsb2FkQ29udGVudDwva2V5PjxhcnJheT48ZGljdD4KICAgIDxrZXk+UGF5bG9hZFR5cGU8L2tleT48c3RyaW5nPmNvbS5hcHBsZS53ZWJDbGlwLm1hbmFnZWQ8L3N0cmluZz4KICAgIDxrZXk+UGF5bG9hZFZlcnNpb248L2tleT48aW50ZWdlcj4xPC9pbnRlZ2VyPgogICAgPGtleT5QYXlsb2FkSWRlbnRpZmllcjwva2V5PjxzdHJpbmc+ZXMuc2VycmFub2lhLmlwYWQubG9jYWwud2ViY2xpcDwvc3RyaW5nPgogICAgPGtleT5QYXlsb2FkVVVJRDwva2V5PjxzdHJpbmc+NjgzNjEwRkMtRTQ2My00MjQ4LTk2QTctOTcwMkM4MTFGNEM5PC9zdHJpbmc+CiAgICA8a2V5PlBheWxvYWREaXNwbGF5TmFtZTwva2V5PjxzdHJpbmc+U2VycmFubyBJQTwvc3RyaW5nPgogICAgPGtleT5MYWJlbDwva2V5PjxzdHJpbmc+U2VycmFubyBJQTwvc3RyaW5nPgogICAgPGtleT5VUkw8L2tleT48c3RyaW5nPmh0dHBzOi8vMTkyLjE2OC4xOC43MToxMjc4NS88L3N0cmluZz4KICAgIDxrZXk+RnVsbFNjcmVlbjwva2V5Pjx0cnVlLz4KICAgIDxrZXk+SXNSZW1vdmFibGU8L2tleT48dHJ1ZS8+CiAgPC9kaWN0PjwvYXJyYXk+CjwvZGljdD48L3BsaXN0Pg==','base64');
const jarvisRoute=(method,url)=>method==='GET'&&(url==='/sesion/jarvis'||url==='/sesion/jarvis/cliente.js'||/^\/sesion\/jarvis\/estado\/[a-f0-9]{32}$/.test(url))||method==='POST'&&url==='/sesion/jarvis/enviar';
const chatGPTRoute=(method,url)=>method==='GET' && (['/sesion/chatgpt','/sesion/chatgpt/cliente.js','/sesion/chatgpt/chat.css'].includes(url)||/^\/sesion\/chatgpt\/estado\/[a-f0-9]{48}$/.test(url)) || method==='POST' && url==='/sesion/chatgpt/enviar';
function authorize(req,opt){
 const {host,ipadIp,passHash}=opt;
 if(req.socket.remoteAddress!==ipadIp || req.headers.host!==host)return 403;
 const m=String(req.headers.authorization||'').match(/^Basic ([A-Za-z0-9+/]{1,1024}={0,2})$/i);
 const actual=m&&createHash('sha256').update(Buffer.from(m[1],'base64')).digest();
 if(!actual||!match(actual,passHash))return 401;
 const route=req.url, method=req.method;
 if(chatGPTRoute(method,route)){
  if(method==='GET')return 200;
  const origin='https://'+host,h=req.headers;
  if(h['x-serrano-chatgpt']!=='1'||h['sec-fetch-site']==='cross-site'||(h.origin!==undefined&&h.origin!==origin)||(h.referer!==undefined&&!h.referer.startsWith(origin+'/')))return 403;
  if(!/^application\/json(?:\s*;\s*charset=utf-8)?$/i.test(h['content-type']||''))return 415;
  const n=Number(h['content-length']);
  if(h['transfer-encoding']!==undefined||!Number.isSafeInteger(n)||n<1||n>24576)return 413;
  return 200;
 }
 if(method==='GET' && route===profilePath)return 200;
 if((permanent.match(method,route)||jarvisRoute(method,route))&&method==='POST'){
  const origin='https://'+host;
  if(req.headers['sec-fetch-site']==='cross-site'||(req.headers.origin&&req.headers.origin!==origin)||(req.headers.referer&&!req.headers.referer.startsWith(origin+'/')))return 403;
  const n=Number(req.headers['content-length']);
  if(req.headers['transfer-encoding']||!Number.isSafeInteger(n)||n<1||n>20000)return 413;
  return 200;
 }
 if((permanent.match(method,route)||jarvisRoute(method,route))&&method==='GET')return 200;
 if(codexRoute(method,route)||newRoute(method,route)){
  if(method==='POST'){
   const origin='https://'+host;
   if(req.headers['sec-fetch-site']==='cross-site'||(req.headers.origin&&req.headers.origin!==origin)||(req.headers.referer&&!req.headers.referer.startsWith(origin+'/')))return 403;
   if(req.headers['transfer-encoding']||req.headers['content-length']!=='54')return 413;
  }
  return 200;
 }
 const isNative=nativeRoute(method,route);
 if(!isNative&&!((method==='GET' && (route==='/puente/'||route==='/puente/app.js'||route==='/puente/ui.css'||/^\/puente\/jobs\/[a-f0-9-]{36}$/.test(route))) || (method==='POST' && (route==='/puente/jobs'||route==='/puente/local'))))return 404;
 if(method==='POST'){
  const origin='https://'+host, reported=req.headers.origin, ref=req.headers.referer;
  if(req.headers['sec-fetch-site']==='cross-site'||(reported&&reported!==origin)||(!reported&&ref&&!ref.startsWith(origin+'/')))return 403;
  if(isNative){
   const n=Number(req.headers['content-length']);
   if(!Number.isSafeInteger(n)||n<1||n>2*1024*1024+16000)return 413;
  } else {
   if(!reported&&(!ref||!ref.startsWith(origin+'/')))return 403;
   if(req.headers['x-serrano-stage']!=='1')return 403;
   if(!/^application\/json(?:\s*;|$)/i.test(req.headers['content-type']||''))return 415;
  }
 }
 return 200;
}
async function start(){
 const base=path.join(process.env.USERPROFILE,'NiPoGi-IA','ipad-certs');
 const c=JSON.parse(fs.readFileSync(path.join(base,'serrano-ipad.json'),'utf8').replace(/^\uFEFF/,''));
 const local=/^192\.168\.\d{1,3}\.\d{1,3}$/;
 if(!local.test(c.localIp)||!local.test(c.ipadIp)||c.ipadIp===c.localIp||!/^[a-f0-9]{64}$/.test(c.passHash))throw Error('Falta el alcance local de la configuración existente.');
 const port=12785, opt={host:c.localIp+':'+port,ipadIp:c.ipadIp,passHash:Buffer.from(c.passHash,'hex')};
 const clientToken=randomBytes(32).toString('hex'), workerToken=randomBytes(32).toString('hex');
 const secrets={key:fs.readFileSync(path.join(base,'serrano-ipad-key.pem')),cert:fs.readFileSync(path.join(base,'serrano-ipad-tls.pem')),minVersion:'TLSv1.2'};
 const page=fs.readFileSync(path.join(__dirname,'index.html'),'utf8').replace(/<p><label>Clave de prueba[\s\S]*?<\/p>/,'');
 const script=fs.readFileSync(path.join(__dirname,'app.js'),'utf8').replace("x.setRequestHeader('Authorization','Bearer '+get('token').value);","if(payload)x.setRequestHeader('X-Serrano-Stage','1');");
  const bridgePage=page.replace('src="/app.js"','src="/puente/app.js"').replace('href="/ui.css"','href="/puente/ui.css"');
 const bridgeScript=script.replace(/'(\/local|\/jobs\/?)(?=')/g,function(_,p){return "'/puente"+p;});
 const groupChatCss=fs.readFileSync(path.join(__dirname,'serrano-integrado','chatgpt.css'));
 const bridgeCss=fs.readFileSync(path.join(__dirname,'ui.css'));
 const bridge=makeServer({clientToken,workerToken,localAnswer:ollama});
 const headers={'Cache-Control':'no-store, no-cache, must-revalidate','Content-Type':'text/plain; charset=utf-8','X-Content-Type-Options':'nosniff','Content-Security-Policy':"default-src 'none'; script-src 'self'; style-src 'self'; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'"};
 const historyKey=randomBytes(32).toString('hex');
 let historyServer, direct, jarvisHandler=null;
 try{direct=permanent.start();}catch{console.error('El conector dedicado de Codex no pudo arrancar.');}
 const {makeJarvisAdapter,makeCodexAdapter}=require('./serrano-integrado/grupo-destinos.cjs');
 const voiceDir=path.join(process.env.USERPROFILE,'SerranoIA-entorno-comun','piper-prueba');
 const makeOllamaAudio=require(path.join(voiceDir,'ollama-audio.cjs')).makeAudio;
 const voiceSettings={dir:require('node:os').tmpdir(),piper:path.join(voiceDir,'piper','piper.exe'),model:path.join(voiceDir,'es_ES-mls_9972-low.onnx')};
 // ChatGPT desde el grupo: solo envíos aprobados uno a uno (texto exacto, destino y motivo),
 // con registro, límite por hora y corte. Requiere grupo-autorizacion.json además del crédito del botón individual.
 const botDir=path.join(process.env.LOCALAPPDATA||'','SerranoIA-OpenAI-Bot');
 const {readGroupPermit,makeChatGPTDestination}=require('./serrano-integrado/chatgpt-existente.cjs');
 const groupPermitPath=path.join(botDir,'grupo-autorizacion.json');
 const bootGroupPermit=readGroupPermit(groupPermitPath);
 const groupChatGPTAllowed=()=>bootGroupPermit!==null&&readGroupPermit(groupPermitPath)===bootGroupPermit;
 let groupExternal;
 try{
  groupExternal=require('./serrano-integrado/envios-externos.cjs').createExternalSends({
   destinations:{chatgpt:makeChatGPTDestination({handler:require('./SerranoIA-candidato/lib/chatgpt.cjs').handle,groupAllowed:groupChatGPTAllowed})},
   hourlyLimit:5,timeoutMs:60000,
   journal:require('./serrano-integrado/registro-envios.cjs').openSendJournal(path.join(botDir,'auditoria-grupo.jsonl'))
  });
  if(groupChatGPTAllowed()){try{groupExternal.setEnabled(true,bootGroupPermit);}catch{console.error('Sala: autorización cerrada; se conservan los recibos.');}}
 }catch{groupExternal=undefined;console.error('Envíos externos del grupo no disponibles; el grupo sigue solo con Qwen.');}
 try{historyServer=await require('./serrano-integrado/history-chat.cjs').listenHistory({groupLocalOllama:true,groupAdapters:{Jarvis:makeJarvisAdapter(()=>jarvisHandler),Codex:makeCodexAdapter(()=>direct?.page)},makeOllamaAudio,voiceSettings,groupChatGPTHandler:require('./SerranoIA-candidato/lib/chatgpt.cjs').handle,groupChatGPTAllowed,groupExternal,groupPrincipal:'ipad',chatgptState:()=>{try{const p=path.join(process.env.LOCALAPPDATA,'SerranoIA-OpenAI-Bot','policy.json');const state=JSON.parse(fs.readFileSync(p,'utf8').replace(/^\uFEFF/,''));return require('./SerranoIA-candidato/lib/consumo.cjs').isCreditWindowOpen(state)?'Disponible':'Saldo pendiente';}catch{return 'Sin activar';}},jarvisState:()=>jarvisHandler?'Disponible':'Pendiente',codexState:()=>direct?.isOnline()?'Online':'Desconectado',history:require('./history.cjs').windowsHistory(),key:historyKey});}catch{console.error('Historial cifrado no disponible. Se mantiene el chat local sin archivo.');}


 async function startJarvis(){
   try{
    const modulePath=path.join(process.env.USERPROFILE,'SerranoIA-entorno-comun','piloto-jarvis','chat-layout-stage-20261201','jarvis-windows-runtime.candidate.cjs');
    const chosen=await require(modulePath).initialize({authorize:()=>true,origin:'https://'+opt.host},{allow:true});
    if(!chosen.ready||chosen.key!=='MCowBQYDK2VwAyEAGSvlH6CoXSQWwF1mb7TLYxHy1OJWovUMnNTRnCTiM-o')throw Error('Identity check');
    const marker=path.join(process.env.LOCALAPPDATA,'SerranoIA-Jarvis-Private','online-'+process.pid+'.json');
    fs.writeFileSync(marker,JSON.stringify({pid:process.pid,activatedAt:Date.now()}),{flag:'wx',mode:0o600});
    jarvisHandler=chosen.handler;
   }catch {
    console.error('Serrano IA: Jarvis no disponible; no afecta a Codex.');
    const retry=setTimeout(startJarvis,60000);retry.unref();
   }
 }
 const gw=https.createServer(secrets,(req,res)=>{
  const status=authorize(req,opt);
  const error=(s,msg,extra={})=>{res.writeHead(s,{...headers,...extra});res.end(msg);};
  if(status!==200)return error(status,status===401?'Introduce las credenciales del acceso local.':'Acceso no disponible.',status===401?{'WWW-Authenticate':'Basic realm="Serrano IA iPad"'}:{});
  if(req.method==='GET'&&req.url==='/sesion/chatgpt/chat.css')return error(200,groupChatCss,{'Content-Type':'text/css; charset=utf-8'});
  if(chatGPTRoute(req.method,req.url)){
   try{return Promise.resolve(require('./SerranoIA-candidato/lib/chatgpt.cjs').handle(req,res)).catch(()=>{if(!res.headersSent)error(503,'Serrano IA Bot no disponible.');else res.destroy();});}
   catch{return error(503,'Serrano IA Bot no disponible.');}
  }
  if(jarvisRoute(req.method,req.url)&&jarvisHandler)return jarvisHandler(req,res).catch(()=>{if(!res.headersSent)error(503,'Jarvis no disponible.');else res.destroy();});
  if(req.method==='GET' && req.url===profilePath){res.writeHead(200,{...headers,'Content-Type':'application/x-apple-aspen-config','Content-Disposition':'attachment; filename="Serrano-IA-iPad.mobileconfig"','Content-Length':profileBytes.length});return res.end(profileBytes);}
  if(!direct&&permanent.match(req.method,req.url))return error(503,'La sesion permanente de Codex no esta disponible. No se usara otra sesion.');
  if(direct&&permanent.match(req.method,req.url))return direct.page(req,res).catch(()=>{if(!res.headersSent)error(503,'El conector de Codex no esta disponible.');else res.destroy();});
  if(permanent.match(req.method,req.url)&&req.url!=='/sesion/codex')return error(503,'El conector de Codex no esta disponible.');
  if(newRoute(req.method,req.url))return pilot03Handler(req,res).catch(()=>{if(!res.headersSent)error(503,'PILOT-03 no esta disponible.');else res.destroy();});
  if(codexRoute(req.method,req.url))return codexHandler(req,res).catch(()=>{if(!res.headersSent)error(503,'La prueba de Codex no esta disponible.');else res.destroy();});
  if(groupRoute(req.method,req.url)&&!historyServer)return error(503,'Grupo trabajo Jarvis no disponible.');
  if(nativeRoute(req.method,req.url))return proxyNative(req,res,error,historyServer?historyServer.address().port:12780,historyServer?historyKey:undefined); if(req.url==='/puente/ui.css'){res.writeHead(200,{...headers,'Content-Type':'text/css; charset=utf-8'});return res.end(bridgeCss);} if(req.url==='/puente/'||req.url==='/puente/app.js'){const home=req.url==='/puente/';res.writeHead(200,{...headers,'Content-Type':home?'text/html; charset=utf-8':'application/javascript; charset=utf-8'});return res.end(home?bridgePage:bridgeScript);}
  const h={Authorization:'Bearer '+clientToken};
  if(req.headers['content-type'])h['Content-Type']=req.headers['content-type'];
  const up=http.request({hostname:'127.0.0.1',port:bridge.address().port,path:req.url.slice(7),method:req.method,headers:h,timeout:165000},r=>{res.writeHead(r.statusCode,{...r.headers,'cache-control':'no-store, no-cache, must-revalidate'});r.pipe(res);});
  up.on('timeout',()=>up.destroy());
  up.on('error',()=>{if(!res.headersSent)error(502,'Puente de pruebas no disponible.');else res.destroy();});
  res.on('close',()=>{if(!res.writableEnded)up.destroy();}); req.pipe(up);
 });
 const fail=e=>{console.error(e.code||'No se pudo iniciar el entorno de pruebas.');process.exit(1);};
 gw.on('error',fail);bridge.on('error',fail);
 bridge.listen(0,'127.0.0.1',()=>gw.listen(port,c.localIp,()=>{console.log('Serrano IA pruebas: HTTPS local en '+opt.host+'; solo iPad autorizado.');void startJarvis();}));
}
if(require.main===module)start().catch(()=>{console.error('No se pudo iniciar el puente.');process.exit(1);});
module.exports={authorize,nativeRoute,proxyNative};
