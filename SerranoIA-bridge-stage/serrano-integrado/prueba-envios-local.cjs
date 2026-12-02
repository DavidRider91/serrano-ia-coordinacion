'use strict';
// Demostración exclusivamente en loopback. No importa ni inicia conectores reales.
const http=require('node:http');
const {createGroupPage}=require('./grupo-web.cjs');
const {createExternalSends}=require('./envios-externos.cjs');
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
function isolatedServer({adapters,external,principal='operador-prueba'}){
 const page=createGroupPage({adapters,external,principal});
 const server=http.createServer(async(req,res)=>{
  // La copia solo sirve el grupo: sin gateway, túnel, ni rutas de conectores individuales.
  if(!['GET','POST'].includes(req.method)||!/^\/grupo-jarvis(?:\/(?:estado|cliente\.js|[a-f0-9]{32}))?$/.test(req.url)){
   res.writeHead(404);return res.end('Ruta fuera de la prueba.');
  }
  const section=(r,title,html,code=200,options={})=>{
   r.writeHead(code,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store','Content-Security-Policy':"default-src 'none'; script-src 'self'; style-src 'unsafe-inline'; connect-src 'self'; form-action 'self'; frame-ancestors 'none'"});
   r.end('<!doctype html><html lang="es"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>'+esc(title)+'</title><style>'+(options.css||'')+'</style><h1>Prueba local · conectores simulados</h1>'+html+(options.groupChat?'<script defer src="/grupo-jarvis/cliente.js"></script>':'')+'</html>');
  };
  if(await page(req,res,section,esc)===false){res.writeHead(404);res.end('Ruta fuera de la prueba.');}
 });
 return server;
}
if(require.main===module){
 const destinations=Object.fromEntries(['jarvis','chatgpt','codex'].map(key=>[key,{label:key+' (simulado)',send:async({id})=>({id,destination:key,state:'delivered'})}]));
 const {mkdtempSync,openSync,writeFileSync,fsyncSync}=require('node:fs');
 const {join}=require('node:path');
 const auditPath=join(mkdtempSync(join(require('node:os').tmpdir(),'serrano-envios-')),'auditoria.jsonl');
 const fd=openSync(auditPath,'ax',0o600);
 const external=createExternalSends({destinations,hourlyLimit:3,audit:event=>{writeFileSync(fd,JSON.stringify(event)+'\n');fsyncSync(fd);}});
 console.log('Registro local del piloto: '+auditPath);
 external.setEnabled(true);
 const adapters={Ollama:async({id})=>({id,agent:'Ollama',state:'responded',text:'Respuesta local simulada'})};
 const server=isolatedServer({adapters,external});
 server.listen(0,'127.0.0.1',()=>console.log('http://127.0.0.1:'+server.address().port+'/grupo-jarvis'));
}
module.exports={isolatedServer};
