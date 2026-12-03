'use strict';
const { createHmac, randomBytes, timingSafeEqual } = require('node:crypto');
const {readFileSync}=require('node:fs');
const {join}=require('node:path');
const groupCss=readFileSync(join(__dirname,'grupo.css'),'utf8');
const client=readFileSync(join(__dirname,'grupo-cliente.js'));
const { createGroup, RETRY_WINDOW_MS } = require('./grupo.cjs');

function createGroupPage({ adapters, timeoutMs, now=Date.now, external, principal } = {}) {
  const group = createGroup({ adapters, timeoutMs, now });
  const messages = new Map();
  const externalByRound=new Map();
  const memberDest={Jarvis:'jarvis',ChatGPT:'chatgpt',Codex:'codex'};
  const token = randomBytes(32).toString('hex');
  const route = '/grupo-jarvis';
  const idKey=randomBytes(32);
  function signature(prefix){return createHmac('sha256',idKey).update(prefix).digest('hex').slice(0,16);}
  // Conserva los 32 caracteres hexadecimales del contrato del cliente y los adaptadores.
  function issueId(){
    const prefix=Math.floor(now()/1000).toString(16).padStart(8,'0')+randomBytes(4).toString('hex');
    return prefix+signature(prefix);
  }
  function expiresFor(id){
    if(!/^[a-f0-9]{32}$/.test(id||''))return null;
    const prefix=id.slice(0,16);
    if(!timingSafeEqual(Buffer.from(id.slice(16),'hex'),Buffer.from(signature(prefix),'hex')))return null;
    const issued=parseInt(prefix.slice(0,8),16)*1000;
    const time=now();
    if(issued>time||issued+RETRY_WINDOW_MS<=time)return null;
    return issued+RETRY_WINDOW_MS;
  }
  function trimMessages(){for(const id of messages.keys())if(!group.status(id)){messages.delete(id);externalByRound.delete(id);}}
  const labels = { pending: 'Esperando respuesta', unavailable: 'Sin conexión', received: 'Recibido', responded: 'Ha respondido', unconfirmed: 'Entrega sin confirmar', not_sent: 'No enviado' };
  const names = 'Qwen local por defecto. Los envíos externos se aprueban por separado.';
  function memberView(id,m){
    const approvalId=externalByRound.get(id)?.get(memberDest[m.name]);
    if(!approvalId)return {...m,label:labels[m.state]};
    const state=external.status(approvalId,principal);
    const answer=state==='entregado'&&typeof external.answer==='function'?external.answer(approvalId,principal):null;
    if(state==='entregado')return {...m,state:answer?'responded':'received',label:answer?'Ha respondido':'Entregado',...(answer?{text:answer}:{})};
    if(state==='en_cola'||state==='despachando')return {...m,state:'pending',label:state==='en_cola'?'En cola':'Entrega sin confirmar'};
    if(state==='cancelado'||state==='no_enviado')return {...m,state:'not_sent',label:state==='cancelado'?'Cancelado':'No enviado'};
    return {...m,state:'unconfirmed',label:'Entrega sin confirmar'};
  }
  function snapshot(){
    trimMessages();
    const rows=[...messages.entries()].slice(-8).map(([id,message])=>({id,message,members:group.status(id).members.map(m=>memberView(id,m)),...(canReviewRound(id)?{canReview:true}:{})}));
    return {messages:rows,token,id:issueId(),pending:rows.some(r=>r.members.some(m=>m.state==='pending'))};
  }
  function json(res,status,body){res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});res.end(JSON.stringify(body));}
  function sendForm() {
    const id = issueId();
    const preset = external?.isEnabled() && typeof external.requiredText === 'string' ? external.requiredText : '';
    return '<form id="grupo-form" class="grupo-compositor" method="post" action="' + route + '"><input type="hidden" name="token" value="' + token + '"><input type="hidden" name="id" value="' + id + '">' +
      '<label class="grupo-solo-lector" for="message">Mensaje para el grupo</label><textarea id="message" name="text" required maxlength="4000" placeholder="Escribe al grupo…"' + (preset ? ' data-pilot-draft="1" autocorrect="off" autocapitalize="off" spellcheck="false"' : '') + '>' + htmlText(preset) + '</textarea>' +
      '<div class="grupo-barra"><p id="grupo-estado" class="grupo-presencia" role="status"></p><button id="grupo-enviar" type="submit">Enviar</button></div></form>';
  }
  const htmlText=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
  let latestExternalReview=null;
  function externalForm() {
    if(!external||typeof principal!=='string'||!principal)return '';
    const lookup='<form method="post" action="'+route+'"><input type="hidden" name="token" value="'+token+'">'+
      '<input type="hidden" name="action" value="status"><label>Recibo <input name="approvalId" maxlength="48" required></label>'+
      '<button type="submit">Consultar entrega sin reenviar</button></form>';
    if(!external.isEnabled())return lookup;
    const options=external.choices().map(d=>'<option value="'+htmlText(d.key)+'">'+htmlText(d.label)+'</option>').join('');
    if(!options)return lookup;
    const together=external.choices().length>1&&external.choices().length<=3&&typeof external.previewSet==='function';
    const unified=together?'<fieldset><legend>Un texto, una autorización por destino</legend><form method="post" action="'+route+'"><input type="hidden" name="token" value="'+token+'"><input type="hidden" name="action" value="preview_set"><label>Texto <textarea name="text" required maxlength="4000"></textarea></label><button type="submit">Revisar destinos sin enviar</button></form></fieldset>':'';
    return unified+'<fieldset><legend>Preparar un envío externo</legend><form method="post" action="'+route+'">'+
      '<input type="hidden" name="token" value="'+token+'"><input type="hidden" name="action" value="preview">'+
      '<label>Destino <select name="destination" required>'+options+'</select></label>'+
      '<label>Texto <textarea name="text" required maxlength="4000"></textarea></label>'+
      '<button type="submit">Revisar texto y destino</button></form></fieldset>'+
      '<form method="post" action="'+route+'"><input type="hidden" name="token" value="'+token+'">'+
      '<button name="action" value="stop" type="submit">Cortar envíos externos y vaciar cola</button></form>'+lookup;
  }
  function canReviewRound(id){
    if(!external||!external.isEnabled()||typeof principal!=='string'||!principal||typeof external.previewSet!=='function')return false;
    const sent=externalByRound.get(id);
    return external.choices().some(d=>Object.values(memberDest).includes(d.key)&&!sent?.has(d.key));
  }
  function reviewRoundForm(id){
    if(!canReviewRound(id))return '';
    return '<form method="post" action="'+route+'"><input type="hidden" name="token" value="'+token+'">'+
      '<input type="hidden" name="roundId" value="'+htmlText(id)+'"><button name="action" value="preview_round" type="submit">Revisar destinos externos de este mensaje</button></form>';
  }
  function handleExternal(form,res,section){
    const show=(body,code)=>section(res,'Envíos externos',body+'<p><a href="'+route+'">Volver al grupo</a></p>',code);
    const action=form.get('action');
    const fields={preview:['destination','text'],preview_set:['text'],preview_round:['roundId'],confirm:['approvalId','reason'],status:['approvalId'],stop:[]};
    if(!external||typeof principal!=='string'||!principal||!Object.hasOwn(fields,action))return show('<p>Solicitud no autorizada.</p>',403);
    const keys=['token','action',...fields[action]];
    if(keys.some(k=>form.getAll(k).length!==1)||[...form.keys()].some(k=>!keys.includes(k)))return show('<p>Solicitud no autorizada.</p>',403);
    const requiredText=typeof external.requiredText === 'string' ? external.requiredText : null;
    const reviewText=action==='preview_round' ? messages.get(form.get('roundId')) : form.get('text');
    if(requiredText!==null && ['preview','preview_set','preview_round'].includes(action) && typeof reviewText==='string' && reviewText!==requiredText)
      return show('<p>Este piloto solo admite el texto exacto <strong>'+htmlText(requiredText)+'</strong>. No se ha preparado ningún envío.</p>',422);
    const check=id=>'<p>Recibo: <code>'+htmlText(id)+'</code></p><form method="post" action="'+route+'"><input type="hidden" name="token" value="'+token+'">'+
      '<input type="hidden" name="action" value="status"><input type="hidden" name="approvalId" value="'+htmlText(id)+'">'+
      '<button type="submit">Consultar entrega sin reenviar</button></form>';
    const renderReceiptLink=()=>latestExternalReview.roundId?'<p><a href="'+route+'/'+latestExternalReview.roundId+'">Ver la ronda y sus respuestas</a></p>':'';
    const review=()=>renderReceiptLink()+'<p>Texto exacto:</p><pre style="white-space:pre-wrap"><span></span>'+htmlText(latestExternalReview.list[0].text)+'</pre>'+
      '<p>Estas aprobaciones son independientes. Cambiar el texto requiere una revisión nueva.</p>'+
      latestExternalReview.list.map(d=>'<section><h3>'+htmlText(d.label)+'</h3>'+
        (latestExternalReview.confirmed.has(d.id)?check(d.id):
          '<form method="post" action="'+route+'"><input type="hidden" name="token" value="'+token+'"><input type="hidden" name="action" value="confirm"><input type="hidden" name="approvalId" value="'+htmlText(d.id)+'"><label>Motivo <input name="reason" maxlength="120" required></label><button type="submit">Autorizar solo '+htmlText(d.label)+'</button></form>')+'</section>').join('');
    try{
      if(latestExternalReview&&now()>=latestExternalReview.expiresAt)latestExternalReview=null;
      if(action==='status'){
        const id=form.get('approvalId');
        if(!/^[a-f0-9]{48}$/.test(id))return show('<p>Recibo inválido.</p>',403);
        const state=external.status(id,principal);
        const labels={en_cola:'En cola',despachando:'Entrega sin confirmar',sin_confirmar:'Entrega sin confirmar',no_enviado:'No enviado',entregado:'Entregado',cancelado:'Cancelado antes del envío'};
        const answer=typeof external.answer==='function'?external.answer(id,principal):null;
        return state?show('<p>'+labels[state]+'</p>'+(answer?'<p>Respuesta:</p><pre style="white-space:pre-wrap"><span></span>'+htmlText(answer)+'</pre>':'')+(latestExternalReview?.list.some(d=>d.id===id)?review():check(id)),200):show('<p>Recibo no disponible. No se reenviará.</p>',404);
      }
      if(action==='stop'){latestExternalReview=null;external.setEnabled(false);return show('<p>Envíos externos cortados. Cola cancelada.</p>',200);}
      if(action==='confirm'){
        const draftId=form.get('approvalId');
        const bound=latestExternalReview?.roundId&&latestExternalReview.list.find(d=>d.id===draftId);
        if(bound&&(!messages.has(latestExternalReview.roundId)||!group.status(latestExternalReview.roundId)))return show('<p>Ronda no disponible. No se envió nada.</p>',409);
        const id=external.confirm({id:draftId,approver:principal,reason:form.get('reason')});
        if(bound){
          const roundId=latestExternalReview.roundId;
          if(!externalByRound.has(roundId))externalByRound.set(roundId,new Map());
          externalByRound.get(roundId).set(bound.destination,id);
        }
        if(latestExternalReview?.list.some(d=>d.id===id)){
          latestExternalReview.confirmed.add(id);
          return show('<p>En cola. La entrega aún no está confirmada.</p>'+review(),202);
        }
        return show('<p>En cola. La entrega aún no está confirmada.</p>'+check(id),202);
      }
      if(action==='preview_round'){
        const roundId=form.get('roundId');
        if(!/^[a-f0-9]{32}$/.test(roundId)||!messages.has(roundId)||!group.status(roundId))return show('<p>Ronda no disponible. No se envió nada.</p>',404);
        const sent=externalByRound.get(roundId);
        const destinations=external.choices().map(d=>d.key).filter(key=>Object.values(memberDest).includes(key)&&!sent?.has(key));
        const list=external.previewSet({text:messages.get(roundId),destinationKeys:destinations,requester:principal});
        latestExternalReview={list,roundId,confirmed:new Set(),expiresAt:now()+300000};
        return show(review(),200);
      }
      if(action==='preview_set'){
        const list=external.previewSet({text:form.get('text'),destinationKeys:external.choices().map(d=>d.key),requester:principal});
        latestExternalReview={list,confirmed:new Set(),expiresAt:now()+300000};
        return show(review(),200);
      }
      const d=external.preview({text:form.get('text'),destination:form.get('destination'),requester:principal});
      latestExternalReview=null;
      return show('<p>Destino: <strong>'+htmlText(d.label)+'</strong></p><p>Texto exacto:</p><pre style="white-space:pre-wrap"><span></span>'+htmlText(d.text)+'</pre><p>Sin adjuntos. Para cambiar el texto o destino, vuelve a preparar el envío.</p>'+
        '<form method="post" action="'+route+'"><input type="hidden" name="token" value="'+token+'"><input type="hidden" name="action" value="confirm">'+
        '<input type="hidden" name="approvalId" value="'+htmlText(d.id)+'"><label>Motivo breve, sin datos sensibles <input name="reason" required maxlength="120"></label>'+
        '<button type="submit">Autorizar este texto para este destino</button></form>',200);
    }catch{return show('<p>No autorizado, caducado o límite alcanzado. No se ha añadido ningún envío nuevo.</p>',409);}
  }
  function conversation(res, section, escape, roundId) {
    const round = roundId ? group.status(roundId) : null;
    if (roundId && !round) return section(res, 'Grupo trabajo Jarvis', '<p>Envío no disponible. No se reenviará automáticamente.</p><p><a href="' + route + '">Volver al grupo</a></p>', 404);
    const data=snapshot();
    const transcript=data.messages.map(r=>'<article class="grupo-turno"><p class="grupo-tu">'+escape(r.message)+'</p>'+r.members.map(m=>'<div class="grupo-respuesta"><strong class="grupo-nombre">'+escape(m.name)+'</strong><span class="grupo-etiqueta">'+escape(m.label)+'</span>'+(m.text?'<p class="grupo-texto">'+escape(m.text)+'</p>':'')+'</div>').join('')+reviewRoundForm(r.id)+'</article>').join('');
    return section(res,'Grupo trabajo Jarvis','<div class="grupo-chat"><h2>Grupo trabajo Jarvis</h2><p class="grupo-miembros">'+names+'</p><div id="grupo-hilo" class="grupo-hilo" aria-label="Conversación">'+(transcript||'<p class="grupo-vacio">Envía un mensaje para empezar la conversación.</p>')+'</div>'+sendForm()+externalForm()+'</div>',200,{groupChat:true,css:groupCss});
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
      if(form.get('token')!==token){
        if(req.headers.accept==='application/json')return json(res,403,{code:'invalid_or_expired_id'});
        return section(res,'Grupo trabajo Jarvis','<p>Formulario no autorizado. No se reenviará automáticamente.</p>',403);
      }
      if(form.has('action'))return handleExternal(form,res,section);
      if (['token','id','text'].some(k => form.getAll(k).length !== 1) || [...form.keys()].some(k=>!['token','id','text'].includes(k)))
        return section(res, 'Grupo trabajo Jarvis', '<p>Formulario no autorizado.</p>', 403);
      const text = form.get('text'), requestedId=form.get('id'), expiresAt=expiresFor(requestedId);
      if(expiresAt===null){
        if(req.headers.accept==='application/json')return json(res,409,{code:'invalid_or_expired_id'});
        return section(res,'Grupo trabajo Jarvis','<p>Formulario no válido o caducado. No se reenviará automáticamente.</p><p><a href="'+route+'">Volver al grupo</a></p>',409);
      }
      const { id, replayed, archived } = group.submit({id:requestedId,text,approval:true,expiresAt});
      trimMessages();
      if (!replayed) messages.set(id,text);
      if(req.headers.accept==='application/json')return json(res,202,{id,nextId:issueId(),archived:archived===true});
      if(archived)return section(res,'Grupo trabajo Jarvis','<p>El envío ya se registró y salió del historial. No se ha reenviado.</p><p><a href="'+route+'">Volver al grupo</a></p>',200);
      res.writeHead(303, { Location: route + '/' + id, 'Cache-Control': 'no-store' });
      return res.end();
    } catch {
      return section(res, 'Grupo trabajo Jarvis', '<p>No se pudo registrar el envío.</p>', 400);
    }
  };
}
module.exports = { createGroupPage };
