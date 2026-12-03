'use strict';
const {test} = require('node:test');
const assert = require('node:assert/strict');
const {generateKeyPairSync} = require('node:crypto');
const {createSlackPublisher, verifiedSignedId} = require('./retorno-windows.cjs');
const {prepare} = require('../SerranoIA-entorno-comun/piloto-jarvis/jarvis-slack-contract.cjs');
const {publicKey, signedRequest} = require('../SerranoIA-entorno-comun/piloto-jarvis/jarvis-signed-relay.cjs');

test('identical text has independent signed IDs, replay keeps its ID, tampering is rejected', () => {
  const {privateKey} = generateKeyPairSync('ed25519'), p = publicKey(privateKey), now = Date.now();
  const a = signedRequest(privateKey, prepare('same text', now)).post.text;
  const b = signedRequest(privateKey, prepare('same text', now)).post.text;
  const first = verifiedSignedId(p,a,now), second = verifiedSignedId(p,b,now);
  assert.notEqual(first.key, second.key);
  assert.equal(first.text, second.text);
  assert.deepEqual(verifiedSignedId(p,a,now), first);
  assert.equal(verifiedSignedId(p,a.replace(first.key,second.key),now), null);
  assert.equal(verifiedSignedId(p,a,now+600001), null);
});

test('outgoing client disables both retry paths; timeout and rate limit attempt once each', async () => {
  for (const code of ['ETIMEDOUT', 'slack_webapi_rate_limited_error']) {
    let calls = 0;
    class WebClient {
      constructor(_token, options) {
        assert.deepEqual(options.retryConfig, {retries:0});
        assert.equal(options.rejectRateLimitedCalls,true);
        this.chat = {postMessage: async () => { calls++; throw Object.assign(new Error(code),{code}); }};
      }
    }
    const publish = createSlackPublisher({WebClient,token:'fake',channel:'private',expectedUser:'jarvis'});
    await assert.rejects(publish({channel:'private',thread:'1796000000.000100',key:'a'.repeat(32),reply:'OK'}),{code});
    assert.equal(calls,1);
  }
});

test('destination is fixed and only matching receipt identity/thread confirms', async () => {
  let calls = 0, user='different';
  const thread='1796000000.000100';
  class WebClient {
    constructor() {
      this.chat = {postMessage: async p => {
        calls++;
        assert.equal(p.thread_ts,thread);
        assert.equal(p.text,'SERRANOIA/1 '+ 'b'.repeat(32)+' OK\nOK');
        return {ok:true,channel:'private',ts:'1796000000.000101',message:{user,thread_ts:thread}};
      }};
    }
  }
  const publish = createSlackPublisher({WebClient,token:'fake',channel:'private',expectedUser:'jarvis'});
  const args={channel:'private',thread,key:'b'.repeat(32),reply:'OK'};
  assert.equal(await publish({...args,channel:'other'}),false);
  assert.equal(calls,0);
  assert.equal(await publish(args),false);
  user='jarvis';
  assert.equal(await publish(args),true);
  assert.equal(calls,2);
});
