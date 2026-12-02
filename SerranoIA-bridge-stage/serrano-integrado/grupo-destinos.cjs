'use strict';

const { Readable } = require('node:stream');
const { setTimeout: sleep } = require('node:timers/promises');

async function call(handler, url, form) {
  const multipart = form instanceof FormData && new Response(form);
  const body = multipart ? Buffer.from(await multipart.arrayBuffer()) : form && Buffer.from(form);
  const req = Object.assign(Readable.from(body ? [body] : []), {
    method: body ? 'POST' : 'GET', url,
    headers: body ? { 'content-type': multipart ? multipart.headers.get('content-type') : 'application/x-www-form-urlencoded', 'content-length': String(body.length) } : {},
  });
  let response;
  const res = {
    writeHead(status) { this.status = status; },
    end(value) { response = { status: this.status, body: String(value || '') }; },
  };
  await handler(req, res);
  return response;
}

function makeJarvisAdapter(getHandler) {
  return async ({ id, text, signal }) => {
    const handler = getHandler();
    if (!handler || signal.aborted) return null;
    const root = '/sesion/jarvis';
    const page = await call(handler, root);
    const nonce = /name="nonce" value="([a-f0-9]{48})"/.exec(page?.body || '')?.[1];
    if (page?.status !== 200 || !nonce || !page.body.includes('data-ready="1"') || signal.aborted) return null;
    const sent = await call(handler, root + '/enviar', new URLSearchParams({ nonce, texto: text }).toString());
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
  return async ({ id, text, signal }) => {
    const handler = getHandler();
    if (!handler || signal.aborted) return null;
    const root = '/sesion/codex';
    const page = await call(handler, root + '/estado/actual');
    if (page?.status !== 200 || signal.aborted) return null;
    const { nonce } = JSON.parse(page.body);
    if (!/^[a-f0-9]{48}$/.test(nonce || '')) return null;
    const form = new FormData();
    form.set('nonce', nonce);
    form.set('texto', text);
    const sent = await call(handler, root + '/enviar', form);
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

module.exports = { makeJarvisAdapter, makeCodexAdapter };
