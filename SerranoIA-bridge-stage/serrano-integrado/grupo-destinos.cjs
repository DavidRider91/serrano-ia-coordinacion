'use strict';

const { Readable } = require('node:stream');
const { setTimeout: sleep } = require('node:timers/promises');

// Solo se adjunta a solicitudes internas; un cliente HTTP no puede enviarlo.
const GROUP_DELIVERY = Symbol.for('serrano.groupDelivery.v1');

async function call(handler, url, form, { beforePost, delivery } = {}) {
  const multipart = form instanceof FormData && new Response(form);
  const body = multipart ? Buffer.from(await multipart.arrayBuffer()) : form && Buffer.from(form);
  const req = Object.assign(Readable.from(body ? [body] : []), {
    method: body ? 'POST' : 'GET', url,
    headers: body ? { 'content-type': multipart ? multipart.headers.get('content-type') : 'application/x-www-form-urlencoded', 'content-length': String(body.length) } : {},
  });
  // La codificación multipart puede ceder el turno. Comprobar tras ella.
  if (body && beforePost && !beforePost()) return null;
  if (body && delivery) req[GROUP_DELIVERY] = delivery;
  let response;
  const res = {
    writeHead(status) { this.status = status; },
    end(value) { response = { status: this.status, body: String(value || '') }; },
  };
  await handler(req, res);
  return response;
}

// «No enviado» se limita a cuando no se ha intentado el POST.
// Después del intento, una respuesta inesperada deja la entrega sin confirmar.
const notSent = (id, agent) => ({ id, agent, state: 'not_sent' });

function makeJarvisAdapter(getHandler) {
  return async ({ id, text, signal, beforePost, delivery: groupDelivery }) => {
    const handler = getHandler();
    if (!handler || signal.aborted) return notSent(id, 'Jarvis');
    const root = '/sesion/jarvis';
    const page = await call(handler, root);
    const nonce = /name="nonce" value="([a-f0-9]{48})"/.exec(page?.body || '')?.[1];
    if (page?.status !== 200 || !nonce || !page.body.includes('data-ready="1"') || signal.aborted) return notSent(id, 'Jarvis');
    const sent = await call(handler, root + '/enviar', new URLSearchParams({ nonce, texto: text }).toString(), { beforePost, delivery: groupDelivery });
    if (sent?.status !== 202) return null;
    const delivery = JSON.parse(sent.body).id;
    if (!/^[a-f0-9]{32}$/.test(delivery || '')) return null;
    while (!signal.aborted) {
      const state = await call(handler, root + '/estado/' + delivery);
      if (state?.status !== 200) return null;
      const result = JSON.parse(state.body);
      if (result.state === 'done') return { id, agent: 'Jarvis', state: 'responded', text: result.answer };
      if (result.state !== 'pending') return null;
      await sleep(1000, undefined, { signal });
    }
    return null;
  };
}

function makeCodexAdapter(getHandler) {
  return async ({ id, text, signal, beforePost, delivery: groupDelivery }) => {
    const handler = getHandler();
    if (!handler || signal.aborted) return notSent(id, 'Codex');
    const root = '/sesion/codex';
    const page = await call(handler, root + '/estado/actual');
    if (page?.status !== 200 || signal.aborted) return notSent(id, 'Codex');
    const { nonce } = JSON.parse(page.body);
    // Sin nonce: Codex está desconectado o ya tiene un mensaje pendiente.
    if (!/^[a-f0-9]{48}$/.test(nonce || '')) return notSent(id, 'Codex');
    const form = new FormData();
    form.set('nonce', nonce);
    form.set('texto', text);
    const sent = await call(handler, root + '/enviar', form, { beforePost, delivery: groupDelivery });
    if (sent?.status !== 303) return null;
    const delivery = nonce.slice(0, 32);
    while (!signal.aborted) {
      const state = await call(handler, root + '/estado/' + delivery);
      if (state?.status !== 200) return null;
      const result = JSON.parse(state.body);
      if (result.id !== delivery) return null;
      if (result.state === 'done') return { id, agent: 'Codex', state: 'responded', text: result.answer };
      if (!['queued', 'claimed'].includes(result.state)) return null;
      await sleep(1000, undefined, { signal });
    }
    return null;
  };
}

// El handler del grupo debe llamar a claim() justo antes de entregar al
// transporte efectivo y no enviar si sale false. No usar aquí el handler
// individual heredado: no implementa ese contrato.
function makeApprovedAgentDestination({ destination, getApprovedHandler, groupAllowed }) {
  const agent = { jarvis: 'Jarvis', codex: 'Codex' }[destination];
  if (!['jarvis', 'codex'].includes(destination) || typeof getApprovedHandler !== 'function'
      || typeof groupAllowed !== 'function') throw new TypeError('Destino aprobado inválido');
  const ask = (destination === 'jarvis' ? makeJarvisAdapter : makeCodexAdapter)(getApprovedHandler);
  return Object.freeze({ label: agent, async send({ id, text, signal, canStart, markStarted }) {
    if (typeof id !== 'string' || !/^[a-f0-9]{48}$/.test(id) || typeof text !== 'string' || !signal
        || typeof canStart !== 'function' || typeof markStarted !== 'function') return null;
    const no = { id, destination, state: 'not_sent' };
    const allowed = () => {
      try { return !signal.aborted && canStart() === true && groupAllowed() === true; }
      catch { return false; }
    };
    if (!allowed()) return no;
    let entered = false, started = false, denied = false;
    const beforePost = () => {
      if (entered || !allowed()) return false;
      entered = true;
      return true;
    };
    const delivery = Object.freeze({ id, destination, signal, claim(verifiedText) {
      if (!entered || started || denied) return false;
      if (verifiedText !== text || !allowed()) { denied = true; return false; }
      markStarted();
      started = true;
      return true;
    } });
    try {
      const reply = await ask({ id, text, signal, beforePost, delivery });
      if (started && reply?.id === id && reply.agent === agent
          && reply.state === 'responded' && typeof reply.text === 'string' && reply.text.trim())
        return { id, destination, state: 'delivered', text: reply.text };
      if (!entered || denied) return no;
      return null;
    } catch { return !entered || denied ? no : null; }
  } });
}

module.exports = { makeJarvisAdapter, makeCodexAdapter, makeApprovedAgentDestination, GROUP_DELIVERY };
