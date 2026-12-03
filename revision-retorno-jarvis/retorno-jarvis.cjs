'use strict';
const fs = require('node:fs/promises');
const path = require('node:path');
const ts = /^\d{10,12}\.\d{6}$/;
const keyPattern = /^[a-f0-9]{32}$/;

// Only the existing trusted receiver supplies these dependencies.
// publish uses its existing identity and reply encoder, with no transport retry.
function createReturn({ dir, channel, readParent, verifyRequest, hasReply, prepareReply, publish, now = Date.now, requireExistingStore = false }) {
  if (!path.isAbsolute(dir) || !channel) throw new TypeError('Persistent directory and fixed channel required');
  return async function handle({ channel: incoming, thread, wire }) {
    if (incoming !== channel || (typeof thread !== 'string' || !ts.test(thread)) || typeof wire !== 'string') return 'ignored';
    if (await readParent(channel, thread) !== wire) return 'ignored';
    const request = verifyRequest(wire, now());
    if (!request || typeof request.key !== 'string' || !keyPattern.test(request.key)) return 'ignored';
    if (await hasReply(channel, thread, request.key)) return 'already-replied';
    if (!requireExistingStore) await fs.mkdir(dir, { recursive: true, mode: 0o700 });
    if (verifyRequest(wire, now())?.key !== request.key) return 'ignored';
    let marker;
    try {
      marker = await fs.open(path.join(dir, request.key + '.json'), 'wx', 0o600);
    } catch (error) {
      if (error.code === 'EEXIST') return 'already-reserved';
      throw error;
    }
    try {
      await marker.writeFile(JSON.stringify({ thread, reservedAt: now() }));
      await marker.sync();
    } finally {
      await marker.close();
    }
    // Never release the reservation, even if preparing or publishing fails.
    const reply = await prepareReply(request);
    if (verifyRequest(wire, now())?.key !== request.key) return 'expired';
    try {
      return (await publish({ channel, thread, key: request.key, reply })) === true
        ? 'replied' : 'unconfirmed';
    } catch {
      return 'unconfirmed';
    }
  };
}
module.exports = { createReturn };
