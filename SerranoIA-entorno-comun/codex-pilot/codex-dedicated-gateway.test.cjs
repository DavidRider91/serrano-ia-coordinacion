'use strict';
const {test}=require('node:test'),a=require('node:assert/strict'),http=require('node:http'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {createPage,match}=require('./codex-dedicated-gateway.cjs'),{openSpool}=require('./codex-dedicated-spool.cjs');
test('composer waits for verified link, stores text+attachment once, shows exact response',async t=>{
 const d=fs.mkdtempSync(path.join(os.tmpdir(),'sia-direct-'));t.after(()=>fs.rmSync(d,{recursive:true,force:true}));
 const spool=openSpool(d,Buffer.alloc(32,8));let last=0;
 const page=createPage({spool,lastSeen:()=>last});
 const s=http.createServer((q,r)=>page(q,r).catch(()=>r.writeHead(500).end()));
 await new Promise((r,j)=>s.once('error',j).listen(0,'127.0.0.1',r));t.after(()=>s.close());
 const root='http://127.0.0.1:'+s.address().port, url=root+'/sesion/codex';
 a.equal(match('GET','/sesion/codex/pilot-03'),false);
 a.equal(match('POST','/sesion/codex/enviar'),true);
 a.match(await (await fetch(url)).text(),/Desconectado/);
 last=Date.now();const live=await (await fetch(url)).text();
 a.match(live,/>Online</);a.match(live,/iPad · NiPoGi · Serrano IA/);
 const nonce=/name="nonce" value="([^"]+)"/.exec(live)[1];
 const f=new FormData();f.append('nonce',nonce);f.append('texto','¿Recibiste el archivo?');f.append('adjunto',new Blob(['hola']), 'prueba.txt');
 const submit=()=>fetch(url+'/enviar',{method:'POST',body:f,redirect:'manual'});
 const x=await submit(); a.equal(x.status,303);a.equal((await submit()).status,303);
 const row=spool.claim();a.equal(row.state,'claimed');a.equal(JSON.parse(row.prompt).attachment.content,'hola');
 spool.recordTurn(row.id,row.lease,'turn-dedicado');spool.reconcile(row.id,'turn-dedicado','Respuesta de prueba');
 const h=await (await fetch(url)).text();a.match(h,/Respuesta de prueba/);a.equal(spool.recent().length,1);
 last=1;a.match(await (await fetch(url)).text(),/Desconectado/);
});

