'use strict';
const fs = require('node:fs');
const path = require('node:path');
const {randomBytes} = require('node:crypto');
const {createConsumptionGuard, isCreditWindowOpen, PROMO_CUTOFF_MS} = require('./consumo.cjs');
const {failure, validatePrompt, payloadFor, parseResponse, invokeHelper} = require('./responses.cjs');

const GROUP_SEND=Symbol.for('serrano.groupSend');
const ROOT = '/sesion/chatgpt';
const PUBLIC = path.join(__dirname,'..','public');
const MAX_BODY = 24576, TTL = 15 * 60 * 1000, MAX_RECORDS = 128;
const headers = {
  'Cache-Control':'no-store, no-cache, must-revalidate','Referrer-Policy':'same-origin',
  'X-Content-Type-Options':'nosniff','Content-Security-Policy':"default-src 'none'; script-src 'self'; style-src 'self'; connect-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'"
};
const errors = {
  INVALID_MESSAGE:[400,'Escribe un mensaje de hasta 4.000 bytes.'],
  CREDIT_WINDOW_CLOSED:[503,'El envío está cerrado. Revisa la autorización y la vigencia del crédito promocional.'],
  BUSY:[429,'Hay otra consulta en curso. Espera a que termine.'],
  DAILY_LIMIT:[429,'Se ha alcanzado el límite diario de intentos.'],
  CREDIT_BUDGET_LIMIT:[429,'Se han agotado los intentos autorizados con el saldo revisado.'],
  QUOTA_STATE_UNAVAILABLE:[503,'El registro de consumo requiere revisión. El envío está cerrado.'],
  NO_CREDENTIAL:[503,'La cuenta del proceso no tiene disponible la credencial del bot.'],
  ACCESS_REJECTED:[503,'El proveedor ha rechazado el acceso del bot.'],
  UPSTREAM_LIMIT:[429,'El proveedor ha limitado la solicitud.'],
  UPSTREAM_UNAVAILABLE:[502,'No se ha podido confirmar una respuesta del proveedor.'],
  NO_ANSWER:[502,'El proveedor ha terminado sin texto visible.'],
  TOKEN_EXPIRED:[409,'La página ha caducado. Abre de nuevo el acceso ChatGPT.'],
  UNKNOWN_JOB:[404,'No se encuentra la consulta. Puede haber caducado.'],
  TOO_MANY:[429,'Hay demasiadas páginas abiertas. Espera antes de abrir otra.'],
};
function reply(res, status, value, type = 'application/json; charset=utf-8') {
  res.writeHead(status, {...headers,'Content-Type':type});
  res.end(type.startsWith('application/json') ? JSON.stringify(value) : value);
}
function errorInfo(e) { return errors[Object.hasOwn(errors,e?.code) ? e.code : 'UPSTREAM_UNAVAILABLE']; }
async function readForm(req) {
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    const bytes = Buffer.from(chunk);
    size += bytes.length;
    if (size > MAX_BODY) throw failure('INVALID_MESSAGE');
    chunks.push(bytes);
  }
  try {
    if (size !== Number(req.headers['content-length'])) throw Error();
    const value = JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(Buffer.concat(chunks)));
    if (!value || Array.isArray(value) || Object.keys(value).length !== 2 ||
        typeof value.token !== 'string' || !/^[a-f0-9]{48}$/.test(value.token)) throw Error();
    return {token:value.token, prompt:validatePrompt(value.prompt)};
  } catch { throw failure('INVALID_MESSAGE'); }
}
function createChat({readPolicy, stateDir, transport = invokeHelper, now = Date.now}) {
  const records = new Map();
  const html = fs.readFileSync(path.join(PUBLIC,'chat.html'),'utf8');
  const js = fs.readFileSync(path.join(PUBLIC,'cliente.js'));
  const css = fs.readFileSync(path.join(PUBLIC,'chat.css'));
  function prune() {
    for (const [id,r] of records) if (!r.running && now() >= r.expires) records.delete(id);
  }
  function ticket() {
    prune();
    if (records.size >= MAX_RECORDS) throw failure('TOO_MANY');
    const id = randomBytes(24).toString('hex');
    records.set(id, {expires:now()+TTL});
    return id;
  }
  async function run(job, prompt, groupSend) {
    try {
      if(groupSend&&!groupSend.allowed())throw failure('GROUP_REVOKED');
      const policy = readPolicy();
      const consume = createConsumptionGuard({stateDir, policy, now});
      const result = await consume(async dayEndMs => {
        const current = readPolicy(), t = now();
        if (!isCreditWindowOpen(current,t) || current.creditVerifiedAtMs !== policy.creditVerifiedAtMs ||
            current.creditValidUntilMs !== policy.creditValidUntilMs || current.maxAttempts !== policy.maxAttempts) throw failure('CREDIT_WINDOW_CLOSED');
        const deadline = Math.min(current.creditValidUntilMs, current.creditVerifiedAtMs+86400000, PROMO_CUTOFF_MS, dayEndMs);
        if (t >= deadline) throw failure('CREDIT_WINDOW_CLOSED');
        const payload=payloadFor(prompt);
        if(groupSend&&!groupSend.allowed())throw failure('GROUP_REVOKED');
        if(groupSend)groupSend.markStarted();
        job.view = {state:'ejecutando'};
        return parseResponse(await transport(payload,deadline));
      });
      job.view = {state:'completado', ...result};
    } catch (e) {
      job.view = e?.code==='GROUP_REVOKED'?{state:'cancelado_antes_envio'}:{state:'error', message:errorInfo(e)[1]};
    } finally {
      job.running = false;
      job.expires = now()+TTL;
    }
  }
  function status(job) {
    if (!job.running && !job.nextToken && records.size < MAX_RECORDS) job.nextToken = ticket();
    return job.nextToken ? {...job.view, nextToken:job.nextToken} : job.view;
  }
  return async function handle(req,res) {
    try {
      prune();
      if (req.method === 'GET') {
        if (req.url === ROOT) {
          const open = isCreditWindowOpen(readPolicy(),now());
          const token = open ? ticket() : randomBytes(24).toString('hex');
          return reply(res,200,html.replace('{{NONCE}}',token).replace('{{AVAILABILITY}}',open?'abierto':'cerrado'),'text/html; charset=utf-8');
        }
        if (req.url === ROOT+'/cliente.js') return reply(res,200,js,'application/javascript; charset=utf-8');
        if (req.url === ROOT+'/chat.css') return reply(res,200,css,'text/css; charset=utf-8');
        const m = /^\/sesion\/chatgpt\/estado\/([a-f0-9]{48})$/.exec(req.url);
        const job = m && records.get(m[1]);
        if (!job?.view) throw failure('UNKNOWN_JOB');
        return reply(res,200,status(job));
      }
      if (req.method !== 'POST' || req.url !== ROOT+'/enviar') throw failure('UNKNOWN_JOB');
      const form = await readForm(req);
      const job = records.get(form.token);
      if (job?.view) return reply(res,202,status(job));
      if (!isCreditWindowOpen(readPolicy(),now())) throw failure('CREDIT_WINDOW_CLOSED');
      if (!job) throw failure('TOKEN_EXPIRED');
      job.running = true;
      job.view = {state:'pensando'};
      reply(res,202,job.view);
      void run(job,form.prompt,req[GROUP_SEND]);
    } catch (e) {
      const [code,message] = errorInfo(e);
      if (!res.headersSent && !res.destroyed) reply(res,code,{state:'error',message});
    }
  };
}
let defaultHandler;
function handle(req,res) {
  if (!defaultHandler) {
    const base = path.join(process.env.LOCALAPPDATA,'SerranoIA-OpenAI-Bot');
    function readPolicy() {
      try { return JSON.parse(fs.readFileSync(path.join(base,'policy.json'),'utf8').replace(/^\uFEFF/,'')); } catch { return {}; }
    }
    defaultHandler = createChat({readPolicy,stateDir:path.join(base,'consumo')});
  }
  return defaultHandler(req,res);
}
module.exports = {createChat, handle};
