'use strict';
const fs=require('node:fs');
const path=require('node:path');
const js=fs.readFileSync(path.join(__dirname,'jarvis-ipad-candidate.js'),'utf8');
const escape=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
function render(nonce,enabled=false){
 if(typeof nonce!=='string'||!/^[a-f0-9]{48}$/.test(nonce))throw TypeError('Invalid form token');
 return '<!doctype html><html lang="es"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="apple-mobile-web-app-capable" content="yes"><title>Jarvis · Serrano IA</title>'+
 '<style>body{background:#121820;color:#f1f5fa;font:18px -apple-system,Arial,sans-serif;max-width:760px;margin:0 auto;padding:16px}a{color:#a7d6ff}textarea,button{box-sizing:border-box;font:inherit;min-height:44px}textarea{width:100%;margin:12px 0;padding:10px}button{padding:10px 20px}pre{white-space:pre-wrap;word-wrap:break-word}</style>'+
 '<p><a href="/">Volver a Serrano IA</a></p><h1>Jarvis</h1><p>Solo se enviará el texto que escribas al canal privado de Slack. No se envían historial ni adjuntos.</p>'+
 '<form id="jarvis-form" data-ready="'+(enabled?'1':'0')+'"><input id="jarvis-nonce" type="hidden" value="'+escape(nonce)+'"><label for="jarvis-text">Tu mensaje</label><textarea id="jarvis-text" maxlength="2000" rows="4"></textarea><button id="jarvis-send" type="submit" disabled>Enviar a Jarvis</button></form><p id="jarvis-state" role="status">'+(enabled?'Preparado':'Conexión pendiente')+'</p><pre id="jarvis-result"></pre><script src="/sesion/jarvis/cliente.js"></script></html>';
}
module.exports={render,js};
