'use strict';
// Regression checks for the v3.3 merged presentation layer (Jarvis bd34aea + Claude v3.2). Sample HTML only; no network.
const assert=require('node:assert/strict');
const {decorateHtml,renderSala,css}=require('./sala-permanente-0312/presentacion-sala.cjs');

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

console.log('7 v3.3/v3.5 checks passed.');
