const assert=require('node:assert/strict');
const {start}=require('./remote-app.cjs');
(async()=>{let calls=0;
 const secret='a'.repeat(64),origin='https://example.invalid';
 const server=await start({secret,port:0,fixture:async q=>{calls++;return 'RESPUESTA_PRUEBA: '+q;}});
 try{
 const base='http://127.0.0.1:'+server.address().port;
 const request=(p,opts={})=>fetch(base+p,{redirect:'manual',...opts,headers:{'x-serrano-relay-key':secret,...opts.headers}});
 assert.equal((await request('/',{headers:{'x-serrano-relay-key':'b'.repeat(64)}})).status,403);
 assert.equal((await request('/')).headers.get('location'),'/sesion/ollama');
 for(const p of ['/historial','/perfil-ipad.mobileconfig','/grupo-jarvis','/sesion/codex','/puente/jobs','/sesion/ollama?chat=foo','/%2fconsultar'])assert.equal((await request(p)).status,404,p);
 const page=await request('/sesion/ollama');assert.equal(page.status,200);
 const html=await page.text(),token=html.match(/name="token" value="([a-f0-9]{64})"/)[1],chat=html.match(/name="chat" value="([a-f0-9]{48})"/)[1];
 const data=()=>{const f=new FormData();for(const [k,v] of Object.entries({q:'prueba aislada',token,chat,async:'1'}))f.set(k,v);return f;};
 for(const headers of [{},{origin:'https://otro.invalid'},{origin,'sec-fetch-site':'cross-site'}])assert.equal((await request('/consultar',{method:'POST',headers,body:data()})).status,403);
 const att=data();att.set('attachment',new Blob(['prueba']),'x.txt');assert.equal((await request('/consultar',{method:'POST',headers:{origin},body:att})).status,400);
 const good=await request('/consultar',{method:'POST',headers:{referer:origin+'/sesion/ollama'},body:data()});assert.equal(good.status,303);const loc=good.headers.get('location');assert.match(loc,/^\/estado\/[a-f0-9]{48}$/);
 const result=await request(loc);assert.equal(result.status,200);assert.match(await result.text(),/RESPUESTA_PRUEBA/);assert.equal(calls,1);
 console.log('REMOTE_TEST_OK');
 }finally{server.closeAllConnections();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});