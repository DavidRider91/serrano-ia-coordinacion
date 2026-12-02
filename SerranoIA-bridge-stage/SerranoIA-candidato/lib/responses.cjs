'use strict';
const path = require('node:path');
const {spawn} = require('node:child_process');

const HELPER = path.join(__dirname, '..', 'transport', 'SerranoOpenAITransport.candidate.exe');
const EXIT_ERRORS = {2:'INVALID_MESSAGE', 3:'NO_CREDENTIAL', 4:'ACCESS_REJECTED', 6:'UPSTREAM_LIMIT', 7:'CREDIT_WINDOW_CLOSED'};
function failure(code) { return Object.assign(new Error(code), {code}); }
function validatePrompt(prompt) {
  if (typeof prompt !== 'string' || !prompt.trim() || !prompt.isWellFormed() || Buffer.byteLength(prompt) > 4000) {
    throw failure('INVALID_MESSAGE');
  }
  return prompt.trim();
}
function payloadFor(prompt) {
  return {model:'gpt-5-mini', input:validatePrompt(prompt), store:false, max_output_tokens:384,
    reasoning:{effort:'minimal'}, instructions:'Responde con claridad. Usa el idioma del usuario.'};
}
function parseResponse(body) {
  if (!['completed','incomplete'].includes(body?.status) || !Array.isArray(body.output)) throw failure('UPSTREAM_UNAVAILABLE');
  const texts = body.output.filter(x => x?.type === 'message' && x.role === 'assistant')
    .flatMap(x => Array.isArray(x.content) ? x.content : [])
    .map(x => x?.type === 'output_text' ? x.text : x?.type === 'refusal' ? x.refusal : undefined)
    .filter(x => typeof x === 'string');
  const text = texts.join('\n').trim().slice(0,10000);
  if (!text) throw failure('NO_ANSWER');
  return {text, partial:body.status === 'incomplete'};
}
function invokeHelper(payload, deadlineMs, spawnImpl = spawn) {
  return new Promise((resolve,reject) => {
    const env = {};
    for (const name of ['SystemRoot','WINDIR','TEMP','TMP']) if (process.env[name]) env[name] = process.env[name];
    let child;
    try {
      child = spawnImpl(HELPER, ['--send-before',String(deadlineMs)], {
        cwd:path.dirname(HELPER), env, windowsHide:true, shell:false, stdio:['pipe','pipe','ignore']
      });
    } catch { reject(failure('UPSTREAM_UNAVAILABLE')); return; }
    let failed = false, size = 0;
    const chunks = [];
    function stop() {
      failed = true;
      child.kill();
    }
    const timer = setTimeout(stop, 25000);
    child.on('error', () => { failed = true; });
    child.stdout.on('error', stop);
    // Un helper que rechaza la ventana puede cerrar stdin antes de que Node termine de escribir.
    child.stdin.on('error', () => {});
    child.stdout.on('data', chunk => {
      size += chunk.length;
      if (size > 262144) { if (!failed) stop(); return; }
      if (!failed) chunks.push(chunk);
    });
    child.once('close', code => {
      clearTimeout(timer);
      if (failed || code !== 0) { reject(failure(!failed && EXIT_ERRORS[code] || 'UPSTREAM_UNAVAILABLE')); return; }
      try { resolve(JSON.parse(Buffer.concat(chunks).toString('utf8'))); }
      catch { reject(failure('UPSTREAM_UNAVAILABLE')); }
    });
    child.stdin.end(JSON.stringify(payload), 'utf8');
  });
}
module.exports = {failure, validatePrompt, payloadFor, parseResponse, invokeHelper};
