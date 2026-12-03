'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { makeApprovedAgentDestination, GROUP_DELIVERY } = require('./grupo-destinos.cjs');
const { createExternalSends } = require('./envios-externos.cjs');
const nonce = 'b'.repeat(48);
const tick = () => new Promise(resolve => setImmediate(resolve));
const exact = '  Dato ficticio: ñ y +  ';

function setup(destination, mode) {
  let open = true, posts = 0, sends = 0, claims = 0;
  let wake;
  const boundary = new Promise(resolve => { wake = resolve; });
  let before;
  const arrived = new Promise(resolve => { before = resolve; });
  const reply = (res, status, value) => { res.writeHead(status); res.end(value); };
  const handler = async (req, res) => {
    if (req.method === 'POST') {
      posts++;
      let text = '';
      for await (const chunk of req) text += chunk;
      if (destination === 'jarvis') assert.equal(new URLSearchParams(text).get('texto'), exact);
      else assert.ok(text.includes(exact));
      const delivery = req[GROUP_DELIVERY];
      assert.equal(delivery.destination, destination);
      before();
      if (mode === 'cancel-in-handler') await boundary;
      if (mode !== 'no-claim') {
        if (!delivery.claim(mode === 'wrong-text' ? exact.trim() : exact)) return reply(res, 403, '');
        claims++;
        assert.equal(delivery.claim(exact), false);
        sends++;
      }
      return reply(res, destination === 'jarvis' ? 202 : 303, JSON.stringify({ id: nonce.slice(0, 32) }));
    }
    if (req.url.endsWith('/' + nonce.slice(0, 32)))
      return reply(res, 200, JSON.stringify(mode === 'bad-receipt' ? { state:'unknown' } : { id: nonce.slice(0,32), state:'done', answer:'OK' }));
    if (mode === 'cancel-on-lookup') open = false;
    return reply(res, 200, destination === 'jarvis' ? '<i data-ready="1"></i><input name="nonce" value="'+nonce+'">' : JSON.stringify({nonce}));
  };
  const live = makeApprovedAgentDestination({ destination, getApprovedHandler: () => handler, groupAllowed: () => open });
  const records = [];
  const service = createExternalSends({ destinations: { [destination]: live }, hourlyLimit: 3, audit: entry => records.push(entry), timeoutMs: 1000 });
  service.setEnabled(true);
  const draft = service.preview({ text: exact, destination, requester: 'owner' });
  assert.equal(draft.text, exact);
  const id = service.confirm({id: draft.id, approver: 'owner', reason: 'Prueba simulada'});
  assert.throws(() => service.confirm({id: draft.id, approver:'owner', reason:'Repetir'}));
  async function finish() {
    for(let i=0;i<80;i++) {
      const result = service.status(id,'owner');
      if(!['en_cola','despachando'].includes(result)) return {result, posts, sends, claims, answer:service.answer(id,'owner')};
      await tick();
    }
    assert.fail('No terminó el despacho');
  }
  return {service, arrived, wake, records, finish};
}

for (const destination of ['jarvis','codex']) {
  test(destination + ' conserva el texto, consume una aprobación y devuelve su respuesta', async () => {
    const f=setup(destination);
    assert.deepEqual(await f.finish(), {result:'entregado',posts:1,sends:1,claims:1,answer:'OK'});
    assert.equal(JSON.stringify(f.records).includes(exact), false);
  });
  for (const [mode, posts] of [['wrong-text',1],['cancel-on-lookup',0]]) {
    test(destination + ' cierra sin enviar: ' + mode, async () => {
      assert.deepEqual(await setup(destination,mode).finish(), {result:'no_enviado',posts,sends:0,claims:0,answer:null});
    });
  }
  test(destination + ' respeta el corte dentro del adaptador antes del transporte', async () => {
    const f=setup(destination,'cancel-in-handler');
    await f.arrived;
    f.service.setEnabled(false);
    f.wake();
    assert.deepEqual(await f.finish(), {result:'no_enviado',posts:1,sends:0,claims:0,answer:null});
  });
  for(const [mode, sends] of [['no-claim',0],['bad-receipt',1]]) {
    test(destination + ' conserva entrega incierta sin reintentar: ' + mode, async () => {
      assert.deepEqual(await setup(destination,mode).finish(), {result:'sin_confirmar',posts:1,sends,claims:sends,answer:null});
    });
  }
}
