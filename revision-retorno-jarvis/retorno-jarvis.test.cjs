'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');
const os = require('node:os');
const { createReturn } = require('./retorno-jarvis.cjs');
const key = 'a'.repeat(32);
async function fixture(t) {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'jarvis-return-'));
  t.after(() => fs.rm(dir, { recursive: true, force: true }));
  const event = { channel: 'private-test', thread: '1796000000.000100', wire: 'signed-fixture' };
  const sent = [], prepared = [];
  let fresh = true;
  const opts = { dir, channel: event.channel, readParent: async () => event.wire,
    verifyRequest: (wire) => fresh && wire === event.wire ? { key } : null,
    hasReply: async () => false, prepareReply: async (req) => { prepared.push(req.key); return 'OK'; },
    publish: async (params) => { sent.push(params); return true; } };
  return { opts, event, sent, prepared, expire: () => { fresh = false; } };
}
test('concurrent receivers reserve once and reply in the original thread', async t => {
  const {opts, event, sent, prepared} = await fixture(t);
  const a = createReturn(opts), b = createReturn(opts);
  assert.deepEqual((await Promise.all([a(event), b(event)])).sort(), ['already-reserved', 'replied']);
  assert.deepEqual(sent, [{channel:event.channel, thread:event.thread, key, reply:'OK'}]);
  assert.deepEqual(prepared, [key]);
  assert.equal(await createReturn(opts)(event), 'already-reserved');
});
test('uncertain or failed publication is never retried by a new receiver', async t => {
  const {opts,event,sent} = await fixture(t);
  const a = createReturn({...opts, publish: async p => { await opts.publish(p); throw new Error('timeout'); }});
  assert.equal(await a(event), 'unconfirmed');
  assert.equal(await createReturn(opts)(event), 'already-reserved');
  assert.equal(sent.length, 1);
});
test('foreign channel, wrong parent, expired request and existing reply are ignored', async t => {
  const {opts,event,sent,prepared,expire} = await fixture(t);
  const a = createReturn(opts);
  assert.equal(await a({...event,channel:'other'}), 'ignored');
  assert.equal(await a({...event,wire:'wrong'}), 'ignored');
  assert.equal(await createReturn({...opts,hasReply:async()=>true})(event), 'already-replied');
  expire();
  assert.equal(await a(event), 'ignored');
  assert.equal(sent.length+prepared.length, 0);
});
test('expiration during response preparation prevents publishing', async t => {
  const {opts,event,sent,expire} = await fixture(t);
  const a = createReturn({...opts,prepareReply:async()=>{ expire(); return 'OK'; }});
  assert.equal(await a(event), 'expired');
  assert.equal(sent.length, 0);
});
test('cannot reserve on a broken store: nothing is prepared or sent', async t => {
  const {opts,event,sent,prepared} = await fixture(t);
  const file = path.join(opts.dir,'not-a-directory');
  await fs.writeFile(file,'test');
  await assert.rejects(createReturn({...opts,dir:file})(event));
  assert.equal(sent.length+prepared.length, 0);
});
