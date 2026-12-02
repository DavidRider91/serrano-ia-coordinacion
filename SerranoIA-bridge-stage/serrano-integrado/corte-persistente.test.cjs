'use strict';
const t=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const os=require('node:os');
const path=require('node:path');
const {setTimeout:sleep}=require('node:timers/promises');
const {openSendJournal}=require('./registro-envios.cjs');
const {createExternalSends}=require('./envios-externos.cjs');
const {makeChatGPTDestination}=require('./chatgpt-existente.cjs');
const {createChat}=require('../SerranoIA-candidato/lib/chatgpt.cjs');
const {prepareConsumptionState}=require('../SerranoIA-candidato/lib/consumo.cjs');
function storage(test){
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'corte-sala-'));
 test.after(()=>fs.rmSync(dir,{recursive:true,force:true}));
 return {dir,file:path.join(dir,'audit.jsonl')};
}
function approve(p){return p.confirm({id:p.preview({text:'ficticio',destination:'chatgpt',requester:'ipad'}).id,approver:'ipad',reason:'prueba'});}
async function until(fn){for(let i=0;i<2000;i++){const value=fn();if(value)return value;await sleep(5);}assert.fail('Estado no alcanzado');}
function moduleWith(send,opts){return createExternalSends({destinations:{chatgpt:{label:'ChatGPT',send}},hourlyLimit:2,...opts});}
for(const mode of ['revocar','cortar'])t('cero POST al '+mode+' durante la preparación',async()=>{
 let open=true, posts=0, release, preparing=false;
 const handler=async(req,res)=>{
  if(req.method==='POST')posts++;
  else if(req.url==='/sesion/chatgpt'){preparing=true;await new Promise(r=>{release=r;});}
  res.writeHead(200);res.end('<div data-availability="abierto"><input type="hidden" id="token" value="'+'a'.repeat(48)+'"></div>');
 };
 const p=moduleWith(makeChatGPTDestination({handler,groupAllowed:()=>open}).send,{audit:()=>{}});
 p.setEnabled(true);
 const id=approve(p);
 await until(()=>preparing);
 if(mode==='revocar')open=false;else p.setEnabled(false);
 release();await until(()=>p.status(id,'ipad')==='no_enviado');
 assert.equal(posts,0);
});
t('revocación tras la entrada al manejador, antes del transporte',async test=>{
 const {dir}=storage(test);await prepareConsumptionState(dir);
 const now=()=>Date.parse('2026-12-02T20:00:00Z');
 const policy={enabled:true,creditVerifiedAtMs:now()-1,creditValidUntilMs:now()+60000,maxAttempts:3};
 let open=true, sends=0, reads=0;
 const handle=createChat({readPolicy:()=>{if(++reads===4)open=false;return policy;},stateDir:dir,now,transport:async()=>{sends++;}});
 const p=moduleWith(makeChatGPTDestination({handler:handle,groupAllowed:()=>open,pollMs:5,maxPoll:2000}).send,{audit:()=>{},timeoutMs:15000});
 p.setEnabled(true);
 const id=approve(p);
 await until(()=>p.status(id,'ipad')==='no_enviado');
 assert.equal(sends,0);assert.equal(open,false);
});
t('tras el corte no vuelve a habilitar por reinicio; conserva estados, nunca reenvía',async test=>{
 const {file}=storage(test);
 let sent=0, release;
 const first=moduleWith(({markStarted})=>{markStarted();sent++;return new Promise(r=>{release=r;});},{journal:openSendJournal(file)});
 first.setEnabled(true);
 const id=approve(first);
 await until(()=>sent===1);
 const queued=approve(first);
 first.setEnabled(false);
 const second=moduleWith(()=>{sent++;},{journal:openSendJournal(file),hourlyLimit:1});
 assert.throws(()=>second.setEnabled(true));
 assert.equal(second.isEnabled(),false);
 assert.equal(second.status(id,'ipad'),'sin_confirmar');
 assert.equal(second.status(id,'otro'),null);
 assert.equal(second.status(queued,'ipad'),'cancelado');
 assert.equal(sent,1);
 second.setEnabled(true,'c'.repeat(48));
 assert.throws(()=>approve(second),/límite/);
 release(null);
 await until(()=>first.status(id,'ipad')==='sin_confirmar');
});
t('cuota reconstruida del registro; no guarda contenido ni respuesta',async test=>{
 const {file}=storage(test), now=()=>1800000000000;
 const journal=openSendJournal(file);
 for(const id of ['a','b'].map(l=>l.repeat(48)))journal.append({id,time:new Date(now()).toISOString(),requester:'ipad',result:'despachando'});
 let calls=0;
 const p=moduleWith(()=>{calls++;},{journal:openSendJournal(file),now});
 p.setEnabled(true);
 assert.throws(()=>approve(p),/límite/);
 assert.equal(p.status('a'.repeat(48),'ipad'),'sin_confirmar');
 assert.equal(calls,0);
 assert.doesNotMatch(fs.readFileSync(file,'utf8'),/ficticio/);
});
t('un registro corrupto o un fallo de persistencia antes del despacho no envía',async test=>{
 const {file}=storage(test);
 fs.writeFileSync(file,'{');
 assert.throws(()=>openSendJournal(file),/incompleto/);
 let calls=0;
 const p=moduleWith(()=>{calls++;},{journal:{entries:[],append(e){if(e.result==='despachando')throw Error('disco');}}});
 p.setEnabled(true);
 approve(p);
 await until(()=>!p.isEnabled());
 assert.equal(calls,0);
});
