'use strict';
const assert=require('node:assert/strict');
const t=require('node:test');
const {once}=require('node:events');
const {spawn,spawnSync}=require('node:child_process');
const fs=require('node:fs');
const os=require('node:os');
const path=require('node:path');
const {createLocalGateway}=require('./ipad-gateway-solo-local.cjs');
async function sandbox(test){
 const calls=[];
 const x=createLocalGateway({answerLocal:async text=>{calls.push(text);return 'Qwen simulado: '+text;}});
 const server=x.listen();
 test.after(()=>{server.closeAllConnections();server.close();});
 await once(server,'listening');
 const addr=server.address();
 assert.equal(addr.address,'127.0.0.1');
 const url='http://127.0.0.1:'+addr.port;
 return {calls,url,get:p=>fetch(url+p),post:(p,data={text:'Prueba sintética'})=>fetch(url+p,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)})};
}
const blocked=[
 ['/sesion/chatgpt/enviar','POST'],['/sesion/jarvis/enviar','POST'],['/sesion/codex/enviar','POST'],
 ['/sesion/codex/prueba','POST'],['/sesion/codex/pilot-03/prueba','POST'],
 ['/sesion/codex/cancelar/'+'a'.repeat(32),'POST'],['/puente/jobs','POST'],
 ['/puente/jobs/00000000-0000-4000-8000-000000000000','GET'],['/worker/claim','POST'],
 ['/puente/worker/claim','POST'],['/worker/jobs/00000000-0000-4000-8000-000000000000','POST'],
 ['/sesion/jarvis','GET'],['/sesion/chatgpt','GET'],['/sesion/codex','GET'],
 ['/sesion/codex/pilot-03','GET'],['/puente/app.js','GET']
];
for(const [path,method] of blocked)t(method+' '+path+' queda fuera del piloto',async test=>{
 const a=await sandbox(test);
 const res=method==='POST'?await a.post(path,{text:'Prueba sintética',confirm:true}):await a.get(path);
 assert.equal(res.status,404);
 assert.equal((await res.json()).error,'Ruta no habilitada en la copia aislada.');
 assert.deepEqual(a.calls,[]);
});
t('Qwen sigue disponible por JSON y por el formulario real del grupo',async test=>{
 const a=await sandbox(test);
 const standalone=await a.post('/puente/local',{text:'individual'});
 assert.equal(standalone.status,200);
 assert.equal((await standalone.json()).answer,'Qwen simulado: individual');
 const page=await a.get('/grupo-jarvis');
 const html=await page.text();
 assert.match(html,/Piloto aislado/);
 assert.doesNotMatch(html,/Preparar un envío externo/);
 const initial=await (await a.get('/grupo-jarvis/estado')).json();
 const data=new URLSearchParams({token:initial.token,id:initial.id,text:'grupo'});
 const req=await fetch(a.url+'/grupo-jarvis',{method:'POST',headers:{accept:'application/json'},body:data});
 assert.equal(req.status,202);
 const replay=await fetch(a.url+'/grupo-jarvis',{method:'POST',headers:{accept:'application/json'},body:data});
 assert.equal(replay.status,202);
 const state=await (await a.get('/grupo-jarvis/estado')).json();
 assert.deepEqual(a.calls,['individual','grupo']);
 assert.equal(state.messages.length,1);
 assert.equal(state.messages[0].members[0].text,'Qwen simulado: grupo');
 assert.deepEqual(state.messages[0].members.slice(1).map(m=>m.state),['not_sent','not_sent','not_sent']);
 const denied=await fetch(a.url+'/grupo-jarvis',{method:'POST',body:new URLSearchParams({token:initial.token,action:'preview',text:'x',destination:'codex'})});
 assert.equal(denied.status,403);
 assert.equal(a.calls.length,2);
});
t('rechaza otro origen y no admite campos de destino en la ruta local',async test=>{
 const a=await sandbox(test);
 const other=await fetch(a.url+'/puente/local',{method:'POST',headers:{origin:'http://example.test','content-type':'application/json'},body:'{"text":"x"}'});
 assert.equal(other.status,403);
 const extra=await a.post('/puente/local',{text:'x',destination:'externo'});
 assert.equal(extra.status,400);
 assert.deepEqual(a.calls,[]);
});
t('el modo CLI arranca en loopback sin configurar runtime, cola ni trabajadores',async test=>{
 const proc=spawn(process.execPath,['iniciar-solo-local.cjs'],{cwd:__dirname,env:{},stdio:['ignore','pipe','pipe']});
 test.after(()=>proc.kill());
 const url=await new Promise((resolve,reject)=>{
  const timer=setTimeout(()=>reject(new Error('No arrancó a tiempo')),5000);
  let output='';
  proc.stdout.on('data',x=>{output+=x.toString();const m=output.match(/http:\/\/127\.0\.0\.1:\d+\//);if(m){clearTimeout(timer);resolve(m[0]);}});
  proc.once('error',e=>{clearTimeout(timer);reject(e);});
  proc.once('exit',code=>{clearTimeout(timer);reject(new Error('CLI cerrada: '+code));});
 });
 const root=await fetch(url,{redirect:'manual'});
 assert.equal(root.status,303);
 assert.equal(root.headers.get('location'),'/grupo-jarvis');
 const worker=await fetch(url+'worker/claim',{method:'POST'});
 assert.equal(worker.status,404);
 // No se invoca el modelo del sistema en el smoke test del ejecutable.
});

t('un argumento desconocido falla antes de cargar cualquier módulo del gateway',test=>{
 // Si la protección falla, este preload corta el proceso antes de importar conectores.
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'serrano-cli-'));
 test.after(()=>fs.rmSync(dir,{recursive:true,force:true}));
 const guard=path.join(dir,'no-runtime.cjs');
 fs.writeFileSync(guard,`const m=require('node:module'), load=m._load; m._load=function(x,p,...args){
  if(p&&/[/\\\\](ipad-gateway|iniciar-solo-local)\\.cjs$/.test(p.filename||'')){
   process.exitCode=99;throw Error('runtime bloqueado por la protección del test: '+x);
  }
  return load.call(this,x,p,...args);
 };`);
 for(const [file,...args] of [
  ['ipad-gateway.cjs','--solo_local'],['ipad-gateway.cjs','--','--solo-local'],
  ['ipad-gateway.cjs','--solo-local','--otro'],['ipad-gateway.cjs','--otro'],
  ['iniciar-solo-local.cjs','--solo_local'],['iniciar-solo-local.cjs','--solo-local']
 ]){
  const run=spawnSync(process.execPath,['--require',guard,file,...args],{cwd:__dirname,env:{},encoding:'utf8',timeout:4000});
  assert.equal(run.status,2,JSON.stringify({file,args,stderr:run.stderr,error:run.error?.message}));
  assert.match(run.stderr,/Argumentos no reconocidos|sin argumentos/);
  assert.equal(run.stdout,'');
 }
});
