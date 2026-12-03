
'use strict';
const http=require('node:http'),assert=require('node:assert/strict');
const {skinResponse}=require('./sala-permanente-0312/presentacion-sala.cjs');
const raw='<!doctype html><html><head><title>Fixture</title></head><body><form id="original"></form></body></html>';
const ct='text/html; charset=utf-8',csp="default-src 'none'; style-src 'unsafe-inline'";
let checks=0;
const server=http.createServer((req,res)=>{
 skinResponse(req,res,'direct');const n=req.headers['x-fixture'];
 if(n==='redirect'||n==='partial'){res.writeHead(n==='redirect'?302:206,{'Content-Type':ct,Location:'/'});return res.end(raw);}
 if(n==='restricted'){res.setHeader('content-security-policy',"default-src 'none'");res.writeHead(200,{'Content-Type':ct});return res.end(raw);}
 if(n==='stream'){res.writeHead(200,{'Content-Type':ct});res.write(raw);return res.end();}
 if(n==='attachment'){res.setHeader('Content-Disposition','attachment');res.writeHead(200,{'Content-Type':ct});return res.end(raw);}
 if(n==='json'){res.setHeader('Content-Type','application/json');return res.end('{"ok":true}');}
 if(n==='headers'){
  res.setHeader('Content-Type',ct);res.setHeader('Content-Length',Buffer.byteLength(raw));res.setHeader('ETag','"old"');
  res.setHeader('Content-Security-Policy',csp);res.writeHead(200);return res.end(raw);
 }
 res.writeHead(200,{'Content-Type':ct,'Content-Length':Buffer.byteLength(raw),'Content-Security-Policy':csp});return res.end(raw);
});
(async()=>{try{
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const url='http://127.0.0.1:'+server.address().port+'/sesion/jarvis';
 for(const [fixture,status,output] of [['redirect',302,raw],['partial',206,raw],['restricted',200,raw],['stream',200,raw],['attachment',200,raw],['json',200,'{"ok":true}'],['headers',200,null],['explicit',200,null]]){
  const res=await fetch(url,{headers:{'x-fixture':fixture},redirect:'manual'}), body=await res.text();
  assert.equal(res.status,status,fixture);
  if(output!==null)assert.equal(body,output,fixture);
  else{
   assert.match(body,/aria-label="Portada">Portada<\/a>/);
   // v3.5 (David, 2026-12-03): no page shows the side menu; the frame marker replaces the «Menú» button check.
   assert.match(body,/<div class="app lg-app lg-sin-menu">/);
   assert.doesNotMatch(body,/>Men&uacute;<\/a>/);
   assert.match(body,/<form id="original">/);
   assert(body.includes('autorizaci\u00f3n'));assert(!body.includes('\uFFFD'));
   assert.equal(res.headers.get('content-security-policy'),csp);
   assert.equal(res.headers.get('etag'),null);
   assert(!res.headers.has('content-length')||+res.headers.get('content-length')===Buffer.byteLength(body));
  }
  if(fixture==='redirect')assert.equal(res.headers.get('location'),'/');
  checks++;
 }
 console.log(checks+' HTTP regression checks passed.');
}finally{server.closeAllConnections();server.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
