'use strict';
const { randomBytes } = require('node:crypto');
const {readFileSync}=require('node:fs');
const {join}=require('node:path');
const groupCss=readFileSync(join(__dirname,'grupo.css'),'utf8');
const client=readFileSync(join(__dirname,'grupo-cliente.js'));
const { createGroup } = require('./grupo.cjs');

function createGroupPage({ adapters, timeoutMs } = {}) {
  const group = createGroup({ adapters, timeoutMs });
  const messages = new Map();
  const token = randomBytes(32).toString('hex');
  const route = '/grupo-jarvis';
  const labels = { pending: 'Esperando respuesta', unavailable: 'Sin conexión', received: 'Recibido', responded: 'Ha respondido', unconfirmed: 'Entrega sin confirmar', not_sent: 'No enviado' };
  const names = 'Ollama, Jarvis, ChatGPT y Codex';
  function snapshot(){
    for(const id of messages.keys())if(!group.status(id))messages.delete(id);
    const rows=[...messages.entries()].slice(-8).map(([id,message])=>({id,message,members:group.status(id).members.map(m=>({...m,label:labels[m.state]}))}));
    return {messages:rows,token,id:randomBytes(16).toString('hex'),pending:rows.some(r=>r.members.some(m=>m.state==='pending'))};
  }
  function json(res,status,body){res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});res.end(JSON.stringify(body));}
  function sendForm() {
    const id = randomBytes(16).toString('hex');
    return '<form id="grupo-form" class="grupo-compositor" method="post" action="' + route + '"><input type="hidden" name="token" value="' + token + '"><input type="hidden" name="id" value="' + id + '">' +
      '<label class="grupo-solo-lector" for="message">Mensaje para el grupo</label><textarea id="message" name="text" required maxlength="4000" placeholder="Escribe al grupo…"></textarea>' +
      '<div class="grupo-barra"><p id="grupo-estado" class="grupo-presencia" role="status"></p><button id="grupo-enviar" type="submit">Enviar</button></div></form>';
  }
  function conversation(res, section, escape, roundId) {
    const round = roundId ? group.status(roundId) : null;
    if (roundId && !round) return section(res, 'Grupo trabajo Jarvis', '<p>Envío no disponible. No se reenviará automáticamente.</p><p><a href="' + route + '">Volver al grupo</a></p>', 404);
    const data=snapshot();
    const transcript=data.messages.map(r=>'<article class="grupo-turno"><p class="grupo-tu">'+escape(r.message)+'</p>'+r.members.map(m=>'<div class="grupo-respuesta"><strong class="grupo-nombre">'+escape(m.name)+'</strong><span class="grupo-etiqueta">'+escape(m.label)+'</span>'+(m.text?'<p class="grupo-texto">'+escape(m.text)+'</p>':'')+'</div>').join('')+'</article>').join('');
    return section(res,'Grupo trabajo Jarvis','<div class="grupo-chat"><h2>Grupo trabajo Jarvis</h2><p class="grupo-miembros">'+names+'</p><div id="grupo-hilo" class="grupo-hilo" aria-label="Conversación">'+(transcript||'<p class="grupo-vacio">Envía un mensaje para empezar la conversación.</p>')+'</div>'+sendForm()+'</div>',200,{groupChat:true,css:groupCss});
  }
  return async function handle(req, res, section, escape) {
    if(req.method==='GET'&&req.url===route+'/estado')return json(res,200,snapshot());
    if(req.method==='GET'&&req.url===route+'/cliente.js'){res.writeHead(200,{'Content-Type':'application/javascript; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});return res.end(client);}
    if (req.method === 'GET' && req.url === route) return conversation(res, section, escape);
    const result = req.method === 'GET' && /^\/grupo-jarvis\/([a-f0-9]{32})$/.exec(req.url);
    if (result) return conversation(res, section, escape, result[1]);
    if (req.method !== 'POST' || req.url !== route) return false;
    if (req.headers['sec-fetch-site'] === 'cross-site' || !/^application\/x-www-form-urlencoded(?:;|$)/i.test(req.headers['content-type'] || ''))
      return section(res, 'Grupo trabajo Jarvis', '<p>Solicitud rechazada.</p>', 403);
    try {
      const chunks = [];
      let size = 0;
      for await (const chunk of req) {
        size += chunk.length;
        if (size > 16384) return section(res, 'Grupo trabajo Jarvis', '<p>Mensaje demasiado largo.</p>', 413);
        chunks.push(chunk);
      }
      const form = new URLSearchParams(Buffer.concat(chunks).toString('utf8'));
      if (['token','id','text'].some(k => form.getAll(k).length !== 1) || form.get('token') !== token)
        return section(res, 'Grupo trabajo Jarvis', '<p>Formulario no autorizado.</p>', 403);
      const text = form.get('text');
      const { id } = group.submit({id:form.get('id'),text,approval:true});
      if (!messages.has(id)) messages.set(id,text);
      if(req.headers.accept==='application/json')return json(res,202,{id,nextId:randomBytes(16).toString('hex')});
      res.writeHead(303, { Location: route + '/' + id, 'Cache-Control': 'no-store' });
      return res.end();
    } catch {
      return section(res, 'Grupo trabajo Jarvis', '<p>No se pudo registrar el envío.</p>', 400);
    }
  };
}
module.exports = { createGroupPage };
