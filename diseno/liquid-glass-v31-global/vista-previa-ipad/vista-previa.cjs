
'use strict';
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),https=require('node:https'),assert=require('node:assert/strict');
const root=path.resolve(process.env.SERRANO_STAGE_DIR||'./stage-local'),base=path.resolve(process.env.SERRANO_TLS_DIR||'./tls-local');
const common=require('./sala-permanente-0312/presentacion-sala.cjs');
const {listenHistory}=require('./serrano-integrado/history-chat.cjs');
const {createGroupPage}=require('./serrano-integrado/grupo-web.cjs');
const {createChat}=require(root+'/SerranoIA-candidato/lib/chatgpt.cjs');
const {createHandler}=require(path.join(path.resolve(process.env.SERRANO_FIXTURES_DIR||'./fixtures-local'),'jarvis-render-fixture.cjs'));
const {render}=require(path.join(path.resolve(process.env.SERRANO_FIXTURES_DIR||'./fixtures-local'),'codex-render-fixture.cjs'));
const allowed=new Set(['/','/sesion/ollama','/sesion/jarvis','/sesion/chatgpt','/sesion/codex','/sesion/codex/herramientas','/historial','/herramientas','/destinos','/grupo-jarvis','/sesion/chatgpt/chat.css']);
const csp="default-src 'none'; style-src 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'";
const guardedAsset=fs.readFileSync(root+'/serrano-integrado/chatgpt.css','utf8');
const blocked=()=>{throw Error('preview: outbound disabled');};
const key=require('node:crypto').randomBytes(32).toString('hex');
const chat=createChat({readPolicy:()=>({}),stateDir:path.join(__dirname,'estado-previa-vacio'),transport:blocked});
const jarvis=createHandler({authorized:()=>true,expectedOrigin:'https://127.0.0.1'});
const group=createGroupPage();
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const test=process.argv.includes('--test');
let server,native;
(async()=>{
 const conf=test?{localIp:'127.0.0.1',ipadIp:'127.0.0.1'}:JSON.parse(fs.readFileSync(path.join(base,'serrano-ipad.json'),'utf8').replace(/^\uFEFF/,''));
 const lan=/^(?:192\.168|10\.\d{1,3}|172\.(?:1[6-9]|2\d|3[01]))\.\d{1,3}\.\d{1,3}$/;
 if(!test&&(!lan.test(conf.localIp)||!lan.test(conf.ipadIp)||conf.ipadIp===conf.localIp))throw Error('Missing isolated home LAN scope');
 const port=test?0:12789;
 const tls=()=>({key:fs.readFileSync(path.join(base,'serrano-ipad-key.pem')),cert:fs.readFileSync(path.join(base,'serrano-ipad-tls.pem')),minVersion:'TLSv1.2'});
 native=await listenHistory({key,history:{list:()=>[]},fixture:blocked});
 const serve=(req,res)=>{
   const send=(status,body)=>{res.statusCode=status;return res.end(body);};
   if(req.socket.remoteAddress!==conf.ipadIp||req.headers.host!==conf.localIp+':'+server.address().port)return send(403,'Vista previa privada');
   if(req.method!=='GET')return send(405,'Vista previa sin envios');
   if(!allowed.has(req.url))return send(404,'No disponible en vista previa');
   res.setHeader('Cache-Control','no-store');
   common.skinResponse(req,res,'direct');
   if(req.url==='/sesion/chatgpt/chat.css'){res.writeHead(200,{'Content-Type':'text/css'});return res.end(guardedAsset+common.css);}
   if(req.url==='/sesion/chatgpt')return void chat(req,res);
   if(req.url==='/sesion/jarvis')return void jarvis(req,res);
   if(req.url==='/sesion/codex'||req.url==='/sesion/codex/herramientas'){
    res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Content-Security-Policy':csp});
    return res.end(render({view:req.url.endsWith('herramientas')?'tools':'chat',status:'offline',nonce:'0'.repeat(48)}));
   }
   if(req.url==='/grupo-jarvis')return void group(req,res,(r,title,html,code=200,options={})=>{
    r.writeHead(code,{'Content-Type':'text/html; charset=utf-8','Content-Security-Policy':csp});
    r.end(common.renderSala(title,html,options));
   },esc);
   const p=http.request({hostname:'127.0.0.1',port:native.address().port,path:req.url,headers:{'x-serrano-proxy':key}},up=>{res.writeHead(up.statusCode,up.headers);up.pipe(res);});
   p.on('error',()=>{if(!res.headersSent)send(502,'Vista previa temporal');else res.destroy();});p.end();
 };
 server=test?http.createServer(serve):https.createServer(tls(),serve);
 await new Promise((ok,no)=>{server.once('error',no);server.listen(port,conf.localIp,ok);});
 if(test){
  const u='http://127.0.0.1:'+server.address().port;
  for(const p of allowed){const r=await fetch(u+p);assert.equal(r.status,200,p);const h=await r.text();assert(h.includes(p.endsWith('.css')?'.lg-wide':'lg-main'),p);}
  assert.equal((await fetch(u+'/grupo-jarvis',{method:'POST'})).status,405);
  assert.equal((await fetch(u+'/grupo-jarvis/estado')).status,404);
  assert.equal(await new Promise((ok,no)=>http.get(u+'/',{headers:{host:'wrong.local'}},r=>{r.resume();ok(r.statusCode);}).on('error',no)),403);
  console.log('PREVIEW SELF-TEST OK: views and blocking checks');
 } else {
  console.log('READY: '+conf.localIp+':'+port+'; auto-closes in 600s');
  await new Promise(ok=>setTimeout(ok,600000));
 }
})().catch(e=>{console.error(e.message);process.exitCode=1;}).finally(()=>{for(const srv of [server,native])if(srv){srv.closeAllConnections();srv.close();}});
