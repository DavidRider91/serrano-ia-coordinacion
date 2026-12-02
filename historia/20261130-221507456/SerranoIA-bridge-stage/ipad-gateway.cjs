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

const nativeRoute=(method,route)=>
 (method==='GET' && (['/historial','/destinos','/herramientas','/cliente.js'].includes(route)||/^\/adjunto\/[a-f0-9]{48}\/[a-f0-9]{48}$/.test(route)||/^\/sesion\/(codex|jarvis|equipo)$/.test(route)||/^\/\?chat=[0-9a-f]{48}$/.test(route)||/^(?:\/(?:\?formulario=caducado|\?consulta=ocupada)?|\/estado\/[a-f0-9]{48})$/.test(route))) ||
 (method==='POST' && (route==='/consultar'||route==='/historial/buscar'));
function proxyNative(req,res,error,upstreamPort=12780,privateKey){
 const h={host:'127.0.0.1:'+upstreamPort}; if(privateKey)h['x-serrano-proxy']=privateKey;
 if(req.method==='POST'){
   for(const k of ['content-type','content-length','sec-fetch-site']) if(req.headers[k])h[k]=req.headers[k];
   if(req.headers.origin)h.origin='http://'+h.host;
 }
 const forward=http.request({hostname:'127.0.0.1',port:upstreamPort,path:req.url,method:req.method,headers:h,timeout:250000},up=>{
   const out={...up.headers,'cache-control':'no-store, no-cache, must-revalidate'};
   if(out.location&&!/^\/(?:estado\/[a-f0-9]{48}|\?(?:formulario=caducado|consulta=ocupada))$/.test(out.location)){up.resume();return error(502,'Redirección no permitida.');}
   for(const k of ['connection','keep-alive','transfer-encoding'])delete out[k];
   res.writeHead(up.statusCode||502,out);up.pipe(res);
 });
 forward.on('timeout',()=>forward.destroy());
 forward.on('error',()=>{if(!res.headersSent)error(502,'El chat del NiPoGi no responde.');else res.destroy();});
 req.on('aborted',()=>forward.destroy());req.on('error',()=>forward.destroy());req.pipe(forward);
}

function authorize(req,opt){
 const {host,ipadIp,passHash}=opt;
 if(req.socket.remoteAddress!==ipadIp || req.headers.host!==host)return 403;
 const m=String(req.headers.authorization||'').match(/^Basic ([A-Za-z0-9+/]{1,1024}={0,2})$/i);
 const actual=m&&createHash('sha256').update(Buffer.from(m[1],'base64')).digest();
 if(!actual||!match(actual,passHash))return 401;
 const route=req.url, method=req.method;
 if(permanent.match(method,route)&&method==='POST'){
  const origin='https://'+host;
  if(req.headers['sec-fetch-site']==='cross-site'||(req.headers.origin&&req.headers.origin!==origin)||(req.headers.referer&&!req.headers.referer.startsWith(origin+'/')))return 403;
  const n=Number(req.headers['content-length']);
  if(req.headers['transfer-encoding']||!Number.isSafeInteger(n)||n<1||n>20000)return 413;
  return 200;
 }
 if(permanent.match(method,route)&&method==='GET')return 200;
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
 const bridgeCss=fs.readFileSync(path.join(__dirname,'ui.css'));
 const bridge=makeServer({clientToken,workerToken,localAnswer:ollama});
 const headers={'Cache-Control':'no-store, no-cache, must-revalidate','Content-Type':'text/plain; charset=utf-8','X-Content-Type-Options':'nosniff','Content-Security-Policy':"default-src 'none'; script-src 'self'; style-src 'self'; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'"};
 const historyKey=randomBytes(32).toString('hex');
 let historyServer, direct;
 try{direct=permanent.start();}catch{console.error('El conector dedicado de Codex no pudo arrancar.');}
 try{historyServer=await require('./history-chat.jarvis-navigation.cjs').listenHistory({codexState:()=>direct?.isOnline()?'Online':'Desconectado',history:require('./history.cjs').windowsHistory(),key:historyKey});}catch{console.error('Historial cifrado no disponible. Se mantiene el chat local sin archivo.');}
 const gw=https.createServer(secrets,(req,res)=>{
  const status=authorize(req,opt);
  const error=(s,msg,extra={})=>{res.writeHead(s,{...headers,...extra});res.end(msg);};
  if(status!==200)return error(status,status===401?'Introduce las credenciales del acceso local.':'Acceso no disponible.',status===401?{'WWW-Authenticate':'Basic realm="Serrano IA iPad"'}:{});
  if(!direct&&permanent.match(req.method,req.url))return error(503,'La sesion permanente de Codex no esta disponible. No se usara otra sesion.');
  if(direct&&permanent.match(req.method,req.url))return direct.page(req,res).catch(()=>{if(!res.headersSent)error(503,'El conector de Codex no esta disponible.');else res.destroy();});
  if(permanent.match(req.method,req.url)&&req.url!=='/sesion/codex')return error(503,'El conector de Codex no esta disponible.');
  if(newRoute(req.method,req.url))return pilot03Handler(req,res).catch(()=>{if(!res.headersSent)error(503,'PILOT-03 no esta disponible.');else res.destroy();});
  if(codexRoute(req.method,req.url))return codexHandler(req,res).catch(()=>{if(!res.headersSent)error(503,'La prueba de Codex no esta disponible.');else res.destroy();});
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
 bridge.listen(0,'127.0.0.1',()=>gw.listen(port,c.localIp,()=>console.log('Serrano IA pruebas: HTTPS local en '+opt.host+'; solo iPad autorizado.')));
}
if(require.main===module)start().catch(()=>{console.error('No se pudo iniciar el puente.');process.exit(1);});
module.exports={authorize,nativeRoute,proxyNative};
