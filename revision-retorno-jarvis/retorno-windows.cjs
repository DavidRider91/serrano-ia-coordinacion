'use strict';
const { execFile } = require('node:child_process');
const { promisify } = require('node:util');
const path = require('node:path');
const { createReturn } = require('./retorno-jarvis.cjs');
const { verifyRequest } = require('../SerranoIA-entorno-comun/piloto-jarvis/jarvis-signed-relay.cjs');
const wireFormat = /^SERRANOIA\/2 ([a-f0-9]{32}) \d{13} [A-Za-z0-9_-]{1,2700} [A-Za-z0-9_-]{86}$/;
const ts = /^\d{10,12}\.\d{6}$/;

function verifiedSignedId(pub, wire, clock) {
  if (typeof wire !== 'string' || /[\r\n]/.test(wire)) return null;
  const envelope = wireFormat.exec(wire);
  if (!envelope) return null;
  const verified = verifyRequest(pub, wire, clock);
  return verified?.key === envelope[1] ? verified : null;
}

function createSlackPublisher({ WebClient, token, channel, expectedUser }) {
  if (!token || !channel || !expectedUser) throw new TypeError('Existing publisher identity and fixed channel required');
  const slack = new WebClient(token, { retryConfig: { retries: 0 }, rejectRateLimitedCalls: true, timeout: 5000 });
  return async ({ channel: destination, thread, key, reply }) => {
    if (destination !== channel || !ts.test(thread) || !/^[a-f0-9]{32}$/.test(key) ||
        typeof reply !== 'string' || !reply.trim() || reply.length > 1500) return false;
    const ack = await slack.chat.postMessage({
      channel, thread_ts: thread, text: 'SERRANOIA/1 ' + key + ' OK\n' + reply,
      mrkdwn: false, link_names: false, unfurl_links: false, unfurl_media: false
    });
    return ack?.ok === true && ack.channel === channel && ts.test(ack.ts) && ack.ts !== thread &&
      ack.message?.thread_ts === thread && ack.message.user === expectedUser;
  };
}

async function assertWindowsStore(dir) {
  if (process.platform !== 'win32') throw new Error('Windows service store required');
  const ps = path.join(process.env.SystemRoot, 'System32', 'WindowsPowerShell', 'v1.0', 'powershell.exe');
  await promisify(execFile)(ps, ['-NoProfile', '-NonInteractive', '-File',
    path.join(__dirname, 'verifica-reserva.ps1'), '-Store', dir],
  { windowsHide: true, timeout: 10000 });
}

// Event team/author/app/attachments checks remain in the existing trusted receiver.
async function createWindowsReturn({ dir, channel, publicKey, readParent, hasReply, prepareReply, WebClient, token, expectedUser }) {
  await assertWindowsStore(dir);
  const handle = createReturn({
    dir, channel, readParent, hasReply, prepareReply, requireExistingStore: true,
    verifyRequest: (wire, clock) => verifiedSignedId(publicKey, wire, clock),
    publish: createSlackPublisher({ WebClient, token, channel, expectedUser })
  });
  return async event => {
    await assertWindowsStore(dir);
    return handle(event);
  };
}
module.exports = { createWindowsReturn, verifiedSignedId, createSlackPublisher };
