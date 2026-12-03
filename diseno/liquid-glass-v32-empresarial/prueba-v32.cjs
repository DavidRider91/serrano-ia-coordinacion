'use strict';
// Regression checks for the v3.2 presentation layer. Sample HTML only; no network.
const assert=require('node:assert/strict');
const {decorateHtml,renderSala,css}=require('./sala-permanente-0312/presentacion-sala.cjs');

// 1. A view without <head>/<body> (current Jarvis page) is framed, and its back link is dropped.
const jarvis='<!doctype html><html lang="es"><meta charset="utf-8"><title>Jarvis</title><style>p{}</style>'+
 '<p><a href="/">Volver a Serrano IA</a></p><h1>Jarvis</h1><p>Texto de ejemplo.</p></html>';
const framed=decorateHtml(jarvis,['Jarvis','/sesion/jarvis'],'direct','link');
assert.match(framed,/<\/head><body class="lg-wide">/);
assert.match(framed,/class="lg-contenido"/);
assert.doesNotMatch(framed,/Volver a Serrano IA/);
assert.match(framed,/Destino con autorizaci/);

// 2. Portada statuses are shown in Spanish.
const home='<!doctype html><html><head></head><body><a>Codex <small>Offline</small></a><a>Qwen <small>Online</small></a></body></html>';
const portada=decorateHtml(home,['Portada','/'],'native','link');
assert.match(portada,/>Desconectado</);
assert.match(portada,/>Disponible</);
assert.doesNotMatch(portada,/>(Online|Offline)</);

// 3. Already framed pages are left as they are.
assert.equal(decorateHtml(framed,['Jarvis','/sesion/jarvis'],'direct','link'),framed);

// 4. CSS keeps the approved iPad rules: no variables, vh/vw, calc, grid layout or gap.
const rules=css.replace(/\/\*[\s\S]*?\*\//g,'');
assert.doesNotMatch(rules,/var\(--|\d(vh|vw)\b|calc\(|display:\s*grid|[{;]\s*gap:/);

// 5. Sala columns: forms are wrapped, never changed; unknown structures are left as they are.
const forms='<form method="post" action="/grupo-jarvis"><input type="hidden" name="token" value="t"><button name="action" value="stop" type="submit">Cortar</button></form>';
const sala='<div class="grupo-chat"><h2>Sala</h2><div id="grupo-hilo" class="grupo-hilo"></div><form id="grupo-form" class="grupo-compositor"><textarea></textarea></form>'+forms+'</div>';
const page=renderSala('Sala',sala,{groupChat:true});
assert.match(page,/<div class="lg-sala-columnas"><div class="lg-sala-conversacion"><div id="grupo-hilo"/);
assert.ok(page.includes('<p class="lg-sala-titulo">Envíos externos</p>'+forms+'</div></div>'));
assert.equal(renderSala('Sala','<p>otro</p>',{groupChat:true}).includes('class="lg-sala-columnas"'),false);
assert.equal(renderSala('Envíos externos',sala,{}).includes('class="lg-sala-columnas"'),false);

console.log('5 v3.2 checks passed.');
