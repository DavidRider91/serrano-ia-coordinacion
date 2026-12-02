'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {listenHistory}=require('../../SerranoIA-bridge-stage/history-chat.jarvis-navigation.cjs');
test('Búsqueda del historial publicado: tildes, dos páginas y consulta privada',async t=>{
  const key='a'.repeat(64),entries=Array.from({length:42},(_,i)=>({id:i.toString(16).padStart(48,'0'),title:'Caso '+(i+1)}));
  const history={list:()=>entries,read:id=>({turns:[{q:'¿Cómo va la síntesis?',a:'Solución de ejemplo'}]})};
  const server=await listenHistory({history,key});
  t.after(()=>server.close());
  const base='http://127.0.0.1:'+server.address().port;
  const headers={'x-serrano-proxy':key};
  const page=await fetch(base+'/historial',{headers});
  assert.equal(page.status,200);assert.match(page.headers.get('cache-control'),/no-store/);
  const html=await page.text();
  assert.match(html,/min-width:44px;min-height:44px/);
  assert.match(html,/apple-mobile-web-app-capable/);
  const token=html.match(/name="token" value="([^"]+)"/)[1];
  async function search(q,offset=0,auth=token,h=headers){return fetch(base+'/historial/buscar',{method:'POST',headers:h,body:new URLSearchParams({token:auth,q,offset})});}
  const a=await search('COMO VA LA SINTESIS'); assert.equal(a.status,200);
  const at=await a.text(); assert.match(at,/1[-\u2013]40 de 42 resultados/);assert.match(at,/Siguientes/);
  const b=await search('solucion',40); assert.equal(b.status,200);
  const bt=await b.text();assert.match(bt,/41[-\u2013]42 de 42 resultados/);assert.match(bt,/Anteriores/);
  assert.match(await (await search('sin coincidencia')).text(),/No se encontraron conversaciones/);
  assert.equal((await search('solucion',0,'no-autorizado')).status,400);
  assert.equal((await search('solucion',0,token,{})).status,403);
});


test('Web Clip: portada, Codex y regreso conservan el mismo origen y no abren otra ventana',async t=>{
  const key='c'.repeat(64);
  const server=await listenHistory({history:{list:()=>[]},key,codexState:()=>'Online'});
  t.after(()=>server.close());
  const home=await fetch('http://127.0.0.1:'+server.address().port+'/',{headers:{'x-serrano-proxy':key}});
  assert.equal(home.status,200);
  assert.match(home.headers.get('cache-control'),/no-store/);
  const html=await home.text();
  assert.match(html,/<meta name="apple-mobile-web-app-capable" content="yes">/);
  const launch=html.match(/<a\b[^>]*href="\/sesion\/codex"[^>]*>Codex<small>Online<\/small><\/a>/);
  assert.ok(launch);
  assert.doesNotMatch(launch[0],/\btarget\s*=/i);
  const {render}=require('../../SerranoIA-entorno-comun/codex-pilot/codex-ipad-live-composer.cjs');
  const chat=render();
  assert.match(chat,/<meta name="apple-mobile-web-app-capable" content="yes">/);
  const back=chat.match(/<a\b[^>]*href="\/"[^>]*>/);
  assert.ok(back);
  assert.doesNotMatch(back[0],/\btarget\s*=/i);
  assert.doesNotMatch(chat,/\bwindow\.open\s*\(/);
});
