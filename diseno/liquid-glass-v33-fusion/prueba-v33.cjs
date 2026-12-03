'use strict';
// Regression checks for the v3.3 merged presentation layer (Jarvis bd34aea + Claude v3.2). Sample HTML only; no network.
const assert=require('node:assert/strict');
const {decorateHtml,renderSala,skinResponse,css}=require('./sala-permanente-0312/presentacion-sala.cjs');

// 2. Portada statuses are shown in Spanish.
const home='<!doctype html><html><head></head><body><a>Codex <small>Offline</small></a><a>Qwen <small>Online</small></a></body></html>';
const portada=decorateHtml(home,['Portada','/'],'native','link');
assert.match(portada,/>Desconectado</);
assert.match(portada,/>Disponible</);
assert.doesNotMatch(portada,/>(Online|Offline)</);

// 3. Already framed pages are left as they are.
assert.equal(decorateHtml(portada,['Portada','/'],'native','link'),portada);

// 4. CSS keeps the approved iPad rules: no variables, vh/vw, calc, grid layout or gap.
const rules=css.replace(/\/\*[\s\S]*?\*\//g,'');
assert.doesNotMatch(rules,/var\(--|\d(vh|vw)\b|calc\(|display:\s*grid|[{;]\s*gap:/);

// 5. Chat header: status next to Portada, one subtitle, no duplicate "Volver" link to the same page.
const chat='<!doctype html><html><head></head><body><header><a href="/">Volver a Serrano IA</a><h1>ChatGPT</h1><p class="sub">x</p></header>'+
 '<div class="statusline"><span id="state">Cargando</span></div><form id="composer"></form></body></html>';
const chatPage=decorateHtml(chat,['ChatGPT','/sesion/chatgpt'],'direct','link');
assert.match(chatPage,/<div class="icono lg-head-status"><div class="statusline"><span id="state">Cargando<\/span><\/div><\/div>/);
assert.match(chatPage,/<p>Destino con autorizaci/);
assert.doesNotMatch(chatPage,/Volver a Serrano IA|lg-back/);
assert.match(chatPage,/<form id="composer"><\/form><p class="lg-chat-note">/);

// 6. Portada tiles: same links, icon, role line and coloured status; unknown shortcuts untouched.
const home2='<!doctype html><html><head></head><body><nav class="home-shortcuts"><a class="shortcut" href="/sesion/codex"><span class="shortcut-label">Codex<small>Offline</small></span></a>'+
 '<a class="shortcut" href="/grupo-jarvis"><span class="shortcut-label">Grupo trabajo Jarvis<small></small></span></a><a class="shortcut" href="/otra"><span class="shortcut-label">Otra</span></a></nav></body></html>';
const tilesPage=decorateHtml(home2,['Portada','/'],'native','link');
assert.match(tilesPage,/<a class="shortcut lg-tile lg-tile-codex" href="\/sesion\/codex"><span class="avatar av-codex" aria-hidden="true">X<\/span><span class="shortcut-label">Codex<small class="lg-estado lg-off">Desconectado<\/small><\/span><span class="lg-rol">/);
assert.match(tilesPage,/<a class="shortcut lg-tile lg-tile-sala" href="\/grupo-jarvis">[\s\S]*?>Sala<\/span>/);
assert.ok(tilesPage.includes('<a class="shortcut" href="/otra"><span class="shortcut-label">Otra</span></a>'));

// 7. Sala columns: forms are wrapped, never changed; unknown structures are left as they are.
const forms='<form method="post" action="/grupo-jarvis"><input type="hidden" name="token" value="t"><button name="action" value="stop" type="submit">Cortar</button></form>';
const sala='<div class="grupo-chat"><h2>Sala</h2><div id="grupo-hilo" class="grupo-hilo"></div><form id="grupo-form" class="grupo-compositor"><textarea></textarea></form>'+forms+'</div>';
const page=renderSala('Sala',sala,{groupChat:true});
assert.match(page,/<div class="lg-sala-columnas"><div class="lg-sala-conversacion"><div id="grupo-hilo"/);
assert.ok(page.includes('<p class="lg-sala-titulo">Envíos externos</p>'+forms+'</div></div>'));
assert.equal(renderSala('Sala','<p>otro</p>',{groupChat:true}).includes('class="lg-sala-columnas"'),false);
assert.equal(renderSala('Envíos externos',sala,{}).includes('class="lg-sala-columnas"'),false);

// 8. v3.4/v3.5: no page has the side menu or «Menú» button; brand title and Herramientas tile
//    on the Portada; chats and the Sala return with «Portada».
const home3='<!doctype html><html><head></head><body><nav class="home-shortcuts"><a class="shortcut" href="/historial"><span class="shortcut-label">Historial</span></a></nav></body></html>';
const portada3=decorateHtml(home3,['Portada','/'],'native','link');
assert.doesNotMatch(portada3,/class="lateral|abrir-menu|class="velo"/);
assert.match(portada3,/<div class="app lg-app lg-sin-menu lg-portada">/);
assert.match(portada3,/<h2>Serrano IA<\/h2>/);
assert.match(portada3,/lg-tile-hist" href="\/historial">[\s\S]*?<\/a><a class="shortcut lg-tile lg-tile-herr" href="\/herramientas">/);
assert.equal(decorateHtml(portada3,['Portada','/'],'native','link'),portada3);
assert.doesNotMatch(chatPage,/class="lateral|abrir-menu|class="velo"|lg-portada/);
assert.match(chatPage,/<div class="app lg-app lg-sin-menu">/);
assert.match(chatPage,/<a class="icono lg-home" href="\/" aria-label="Portada">Portada<\/a>/);
assert.doesNotMatch(page.replace(/<style>[\s\S]*?<\/style>/,''),/class="lateral|abrir-menu/);
assert.match(page,/>Escribir<\/a><a class="icono lg-home" href="\/" aria-label="Portada">Portada<\/a>/);

// 9. v3.7: the Sala served by the native app in its legacy shell («Serrano IA 2.0»)
//    is framed like renderSala: no legacy header, nav or <h1>, and the shell's own
//    rules are dropped while the group styles stay.
const shellCss='a{display:inline-block;padding-top:8px}header>div{padding:14px 20px}textarea{min-height:110px}';
const groupCss='.grupo-chat{max-width:680px}';
const legacy=(body)=>'<!doctype html><html lang="es"><head><title>Grupo trabajo Jarvis</title><style>'+shellCss+groupCss+'</style></head><body><header><div>Serrano IA 2.0</div></header><main><nav><a href="/" class="btn">Portada</a><a href="/sesion/ollama" class="btn">Ollama local</a></nav><h1>Grupo trabajo Jarvis</h1>'+body+'</main><script defer src="/grupo-jarvis/cliente.js"></script></body></html>';
const groupBody='<div class="grupo-chat"><h2>Grupo trabajo Jarvis</h2><div id="grupo-hilo" class="grupo-hilo"></div><form id="grupo-form" method="post"><textarea name="text"></textarea></form><form id="ext"><button>Cortar env&iacute;os externos y vaciar cola</button></form></div>';
const salaNat=decorateHtml(legacy(groupBody),['Sala','/grupo-jarvis',true],'native','inline');
assert.doesNotMatch(salaNat,/Serrano IA 2\.0|Ollama local|<h1>/);
assert.match(salaNat,/<div class="app lg-app lg-sin-menu"><main class="principal vidrio flotante lg-main">/);
assert.match(salaNat,/<h2>Sala<\/h2>/);
assert.match(salaNat,/>Escribir<\/a><a class="icono lg-home" href="\/" aria-label="Portada">Portada<\/a>/);
assert.match(salaNat,/<div class="lg-sala-columnas"><div class="lg-sala-conversacion"><div id="grupo-hilo"/);
assert.match(salaNat,/lg-sala-externos[\s\S]*Cortar env&iacute;os externos/);
assert.match(salaNat,/<\/main><\/div><script defer src="\/grupo-jarvis\/cliente\.js"><\/script><\/body><\/html>$/);
assert.ok(!salaNat.includes(shellCss)&&salaNat.includes(groupCss),'legacy shell rules dropped, group styles kept');
assert.equal(decorateHtml(salaNat,['Sala','/grupo-jarvis',true],'native','inline'),salaNat);
const review=decorateHtml(legacy('<div class="grupo-chat"><p>Revisi&oacute;n</p></div>'),['Sala','/grupo-jarvis',false],'native','inline');
assert.match(review,/<div class="lg-contenido lg-revision">/);
assert.doesNotMatch(review.replace(/<style>[\s\S]*?<\/style>/g,''),/lg-escribir|Serrano IA 2\.0/);
// The native route is recognised by skinResponse; renderSala output is not framed twice.
const fake=(url,method='GET')=>{const out={};const res={getHeader:()=>undefined,removeHeader(){},writeHead(){out.head=arguments;return this},write(){},end(b){out.body=b}};skinResponse({url,method},res,'native');return {res,out};};
for(const [url,method] of [['/grupo-jarvis','GET'],['/grupo-jarvis','POST'],['/grupo-jarvis/'+'0'.repeat(32),'GET']]){
 const {res,out}=fake(url,method);res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Content-Security-Policy':"default-src 'none'; style-src 'unsafe-inline'; script-src 'self'"});res.end(legacy(groupBody));
 assert.match(out.body,/lg-main/,url+' '+method);assert.doesNotMatch(out.body,/Serrano IA 2\.0/);
}
{const {res,out}=fake('/grupo-jarvis');res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});res.end(page);assert.equal(out.body,page);}

console.log('8 v3.3/v3.7 checks passed.');
