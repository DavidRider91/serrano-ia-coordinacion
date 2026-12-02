'use strict';

const fs = require('node:fs/promises');
const path = require('node:path');

const DAY_MS = 86_400_000;
const MAX_DAILY = 10;
// Al desconocer la hora de caducidad, se cierra al comenzar el 12 en Madrid.
const PROMO_CUTOFF_MS = Date.parse('2026-12-11T23:00:00Z');

function failure(code) {
  return Object.assign(new Error(code), { code });
}

function checkWindow(policy, time) {
  const { enabled, creditVerifiedAtMs, creditValidUntilMs, maxAttempts } = policy;
  if (enabled !== true || !Number.isSafeInteger(time) ||
      !Number.isSafeInteger(creditVerifiedAtMs) || creditVerifiedAtMs < 0 ||
      !Number.isSafeInteger(creditValidUntilMs) ||
      creditValidUntilMs - creditVerifiedAtMs > DAY_MS ||
      creditValidUntilMs > PROMO_CUTOFF_MS ||
      time < creditVerifiedAtMs || time >= creditValidUntilMs ||
      !Number.isInteger(maxAttempts) || maxAttempts < 1 || maxAttempts > MAX_DAILY) {
    throw failure('CREDIT_WINDOW_CLOSED');
  }
}

function isCreditWindowOpen(policy, nowMs = Date.now()) {
  try { checkWindow(policy || {}, nowMs); return true; }
  catch { return false; }
}

async function localIO(operation) {
  try { return await operation(); }
  catch { throw failure('QUOTA_STATE_UNAVAILABLE'); }
}

async function takeLock(lockPath) {
  try { await fs.mkdir(lockPath, { mode: 0o700 }); }
  catch (error) {
    throw failure(error.code === 'EEXIST' ? 'BUSY' : 'QUOTA_STATE_UNAVAILABLE');
  }
}

const INDEX_FILE = 'quota-index.json';

async function writeIndex(dir, flags, count) {
  const handle = await fs.open(path.join(dir, INDEX_FILE), flags, 0o600);
  try {
    await handle.truncate(0);
    await handle.writeFile(JSON.stringify({ version: 1, count }), 'utf8');
    await handle.sync();
  } finally { await handle.close(); }
}

// Operación administrativa de primera instalación. Nunca se llama desde el envío.
async function prepareConsumptionState(stateDir) {
  if (typeof stateDir !== 'string' || !path.isAbsolute(stateDir)) throw failure('QUOTA_STATE_UNAVAILABLE');
  const lockPath = path.join(stateDir, 'in-flight.lock');
  await takeLock(lockPath);
  try {
    await localIO(async () => {
      const entries = await fs.readdir(stateDir);
      if (entries.length !== 1 || entries[0] !== 'in-flight.lock') throw Error();
      await writeIndex(stateDir, 'wx', 0);
    });
  } finally { await localIO(() => fs.rmdir(lockPath)); }
}

function utcDay(time) {
  return new Date(time).toISOString().slice(0, 10);
}

async function readReservations(dir) {
  const entries = await fs.readdir(dir, { withFileTypes: true });
  const indexEntry = entries.find(e => e.name === INDEX_FILE);
  const indexPath = path.join(dir, INDEX_FILE);
  if (!indexEntry?.isFile() || (await fs.stat(indexPath)).size > 128) throw Error();
  const index = JSON.parse(await fs.readFile(indexPath, 'utf8'));
  const reservations = [];
  for (const entry of entries) {
    if (!entry.name.startsWith('attempt-')) continue;
    const file = path.join(dir, entry.name);
    if (!entry.isFile() || (await fs.stat(file)).size > 400) throw Error();
    const record = JSON.parse(await fs.readFile(file, 'utf8'));
    const { usedAtMs, creditVerifiedAtMs, maxAttempts, slot } = record;
    if (!Number.isSafeInteger(usedAtMs) || !Number.isSafeInteger(creditVerifiedAtMs) ||
        creditVerifiedAtMs < 0 || creditVerifiedAtMs > usedAtMs ||
        !Number.isInteger(maxAttempts) || maxAttempts < 1 || maxAttempts > MAX_DAILY ||
        !Number.isInteger(slot) || slot < 1 || slot > MAX_DAILY ||
        entry.name !== reservationName(usedAtMs, slot)) throw Error();
    reservations.push(record);
  }
  if (index.version !== 1 || index.count !== reservations.length) throw Error();
  return reservations;
}

function reservationName(time, slot) {
  return `attempt-${utcDay(time)}-${String(slot).padStart(2, '0')}.json`;
}

async function reserve(dir, policy, time) {
  const records = await localIO(() => readReservations(dir));
  if (records.some(r => r.usedAtMs > time || r.creditVerifiedAtMs > policy.creditVerifiedAtMs)) {
    throw failure('CREDIT_WINDOW_CLOSED');
  }
  const today = records.filter(r => utcDay(r.usedAtMs) === utcDay(time));
  if (today.some(r => r.slot > today.length)) throw failure('QUOTA_STATE_UNAVAILABLE');
  if (today.length >= MAX_DAILY) throw failure('DAILY_LIMIT');
  const grant = records.filter(r => r.creditVerifiedAtMs === policy.creditVerifiedAtMs);
  if (grant.some(r => r.maxAttempts !== policy.maxAttempts)) throw failure('CREDIT_WINDOW_CLOSED');
  if (grant.length >= policy.maxAttempts) throw failure('CREDIT_BUDGET_LIMIT');
  const slot = today.length + 1;
  const record = { usedAtMs: time, creditVerifiedAtMs: policy.creditVerifiedAtMs, maxAttempts: policy.maxAttempts, slot };
  await localIO(async () => {
    const handle = await fs.open(path.join(dir, reservationName(time, slot)), 'wx', 0o600);
    try {
      await handle.writeFile(JSON.stringify(record), 'utf8');
      await handle.sync();
    } finally { await handle.close(); }
    // La falta de correspondencia entre índice y reservas impide cualquier envío posterior.
    await writeIndex(dir, 'r+', records.length + 1);
  });
  return {file:reservationName(time,slot), previousCount:records.length};
}

// Solo bajo el mismo bloqueo y si el llamador confirma que no invocó el
// transporte. Una interrupción parcial deja el índice inconsistente y cierra.
async function releaseUnused(dir,reservation){
  await localIO(async()=>{
    await fs.unlink(path.join(dir,reservation.file));
    await writeIndex(dir,'r+',reservation.previousCount);
  });
}

function createConsumptionGuard({ stateDir, policy, now = Date.now } = {}) {
  const approval = Object.freeze({ ...policy });
  return async function run(send) {
    checkWindow(approval, now());
    if (typeof stateDir !== 'string' || !path.isAbsolute(stateDir) || typeof send !== 'function') {
      throw failure('QUOTA_STATE_UNAVAILABLE');
    }
    const lockPath = path.join(stateDir, 'in-flight.lock');
    await takeLock(lockPath);
    try {
      const time = now();
      checkWindow(approval, time);
      const reservation=await reserve(stateDir, approval, time);
      const dispatchTime = now();
      checkWindow(approval, dispatchTime);
      if (dispatchTime < time || utcDay(dispatchTime) !== utcDay(time)) throw failure('CREDIT_WINDOW_CLOSED');
      const dayEndMs = (Math.floor(time / DAY_MS) + 1) * DAY_MS;
      const unused=Symbol('reserva sin transporte');
      const decline=()=>{throw unused;};
      try{return await send(dayEndMs,decline);}
      catch(error){
        if(error!==unused)throw error;
        await releaseUnused(stateDir,reservation);
        throw failure('GROUP_REVOKED');
      }
    } finally {
      // Si el proceso termina durante el envío, permanece el bloqueo para revisión manual.
      await localIO(() => fs.rmdir(lockPath));
    }
  };
}

module.exports = { createConsumptionGuard, prepareConsumptionState, isCreditWindowOpen, PROMO_CUTOFF_MS };
