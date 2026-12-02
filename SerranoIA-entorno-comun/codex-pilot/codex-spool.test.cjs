const {test}=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),p=require('node:path'),c=require('node:crypto');
const {openSpool}=require('./codex-spool.cjs');
test('encrypted restart recovery and no implicit redispatch',t=>{
const dir=fs.mkdtempSync(p.join(os.tmpdir(),'serrano-spool-'));t.after(()=>{for(const n of fs.readdirSync(dir))fs.unlinkSync(p.join(dir,n));fs.rmdirSync(dir);});
const k=c.randomBytes(32),id='a'.repeat(32),id2='b'.repeat(32);
let s=openSpool(dir,k);
s.put(id,'Un mensaje ficticio');a.throws(()=>s.put(id,'Otro'));
const {lease}=s.claim();a.ok(lease);s.put(id2,'Segundo');
s=openSpool(dir,k);a.equal(s.claim(),null);a.equal(s.get(id).state,'claimed');
a.throws(()=>s.settle(id,'bad','done','Respuesta'));
s.settle(id,lease,'done','Respuesta');a.equal(s.settle(id,lease,'done','Respuesta').value,'Respuesta');
a.equal(s.claim().id,id2);
a.equal(openSpool(dir,k).get(id).value,'Respuesta');
const raw=fs.readFileSync(p.join(dir,id+'.enc'));a.equal(raw.includes('mensaje ficticio'),false);a.equal(raw.includes('Respuesta'),false);
a.throws(()=>openSpool(dir,c.randomBytes(32)).get(id));raw[29]^=4;fs.writeFileSync(p.join(dir,id+'.enc'),raw);a.throws(()=>s.get(id));
});

test('recover the exact acknowledged turn after process restart without redispatch',t=>{
 const {spawnSync}=require('node:child_process');
 const dir=fs.mkdtempSync(p.join(os.tmpdir(),'serrano-turn-'));t.after(()=>{for(const n of fs.readdirSync(dir))fs.unlinkSync(p.join(dir,n));fs.rmdirSync(dir);});
 const k=c.randomBytes(32),id='c'.repeat(32),next='d'.repeat(32),turn='turn-prueba-ficticia';
 const s=openSpool(dir,k);s.put(id,'Mensaje de prueba');const {lease}=s.claim();s.put(next,'Siguiente');
 a.throws(()=>s.recordTurn(id,'bad',turn),/invalid/);
 s.recordTurn(id,lease,turn);a.equal(s.recordTurn(id,lease,turn).turnId,turn);
 a.throws(()=>s.recordTurn(id,lease,'otro'),/already/);
 s.settle(id,lease,'uncertain','Se interrumpió la conexión');
 const child=spawnSync(process.execPath,['-e',`
   const a=require('node:assert/strict');
   const [lib,dir,id,next,turn]=process.argv.slice(1);
   const s=require(lib).openSpool(dir,Buffer.from(require('node:fs').readFileSync(0,'utf8'),'hex'));
   a.equal(s.claim(),null);a.equal(s.get(id).turnId,turn);
   a.throws(()=>s.reconcile(id,'otro','Respuesta ajena'),/unexpected/);
   a.equal(s.reconcile(id,turn,'Respuesta original').state,'done');
   a.equal(s.reconcile(id,turn,'Respuesta original').value,'Respuesta original');
   a.throws(()=>s.reconcile(id,turn,'Respuesta distinta'),/not recoverable/);
   a.equal(s.claim().id,next);
 `,require.resolve('./codex-spool.cjs'),dir,id,next,turn],{input:k.toString('hex'),encoding:'utf8'});
 a.equal(child.status,0,child.stderr);a.equal(s.get(id).value,'Respuesta original');
});

test('a send interrupted before acknowledging a turn requires reconciliation, never a retry',t=>{
 const dir=fs.mkdtempSync(p.join(os.tmpdir(),'serrano-unknown-'));t.after(()=>{for(const n of fs.readdirSync(dir))fs.unlinkSync(p.join(dir,n));fs.rmdirSync(dir);});
 const k=c.randomBytes(32),id='e'.repeat(32);const s=openSpool(dir,k);
 s.put(id,'Mensaje de prueba');const {lease}=s.claim();s.settle(id,lease,'uncertain','Sin identificador devuelto');
 const restarted=openSpool(dir,k);a.equal(restarted.claim(),null);a.throws(()=>restarted.reconcile(id,'otro','No verificado'),/unexpected/);
});

