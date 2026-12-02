'use strict';
const assert=require('node:assert/strict');
const t=require('node:test');
const {once}=require('node:events');
const {createExternalSends}=require('./envios-externos.cjs');
const {isolatedServer}=require('./prueba-envios-local.cjs');
const tick=()=>new Promise(setImmediate);
function setup({hourlyLimit=3,now,send,timeoutMs,audit}={}){
 const sent=[], events=[];
 const destinations=Object.fromEntries(['jarvis','chatgpt','codex'].map(key=>[key,{label:key+' · destino simulado '+key,send:async data=>{
  sent.push({key,id:data.id,text:data.text});
  return send?send(key,data):{id:data.id,destination:key,state:'delivered'};
 }}]));
 const p=createExternalSends({destinations,hourlyLimit,now,timeoutMs,audit:audit|| (entry=>events.push(entry))});
 const preview=(text='ficticio',destination='jarvis',requester='a')=>p.preview({text,destination,requester});
 const confirm=(id,approver='a',reason='prueba')=>p.confirm({id,approver,reason});
 return {p,preview,confirm,sent,events};
}
t('cerrado de fábrica; fuera de lista nunca se prepara ni se envía',()=>{
 const {p,preview,sent}=setup();
 assert.throws(()=>preview());
 p.setEnabled(true);
 assert.throws(()=>preview('x','no-autorizado'));
 assert.equal(sent.length,0);
});
t('una aprobación exacta y de uso único; auditoría sin el mensaje',async()=>{
 const {p,preview,confirm,sent,events}=setup();
 p.setEnabled(true);
 const {id}=preview('texto reservado');
 assert.throws(()=>confirm(id,'otro-usuario'));
 assert.throws(()=>confirm(id,'a',' '));
 assert.equal(sent.length,0);
 confirm(id);
 assert.throws(()=>confirm(id));
 await tick();
 assert.deepEqual(sent,[{id,key:'jarvis',text:'texto reservado'}]);
 assert.deepEqual(events.map(x=>x.result),['en_cola','despachando','entregado']);
 assert.equal(events.at(-1).approver,'a');
 assert.equal(events.at(-1).requester,'a');
 assert.equal(events.at(-1).reason,'prueba');
 assert.ok(events.at(-1).time);
 assert.ok(!JSON.stringify(events).includes('texto reservado'));
});
t('cambiar texto o destino exige nueva confirmación; vista previa caduca',async()=>{
 let time=1800000000000;
 const {p,preview,confirm,sent}=setup({now:()=>time});p.setEnabled(true);
 const original=preview('uno'), edit=preview('dos'), changed=preview('dos','codex');
 assert.throws(()=>confirm(original.id));assert.throws(()=>confirm(edit.id));
 time+=300000;assert.throws(()=>confirm(changed.id));await tick();assert.equal(sent.length,0);
});
t('cuota móvil de una hora también limita lo que se deja en cola',async()=>{
 let time=1800000000000;
 const {p,preview,confirm,sent}=setup({hourlyLimit:1,now:()=>time});p.setEnabled(true);
 confirm(preview('1').id);
 assert.throws(()=>confirm(preview('2').id));
 await tick();time+=3599999;
 assert.throws(()=>confirm(preview('3').id));
 time++;confirm(preview('4').id);await tick();assert.equal(sent.length,2);
});
t('interruptor cancela la cola, invalida aprobaciones y no recupera lo cancelado',async()=>{
 let finish;const {p,preview,confirm,sent,events}=setup({send:()=>new Promise(r=>{finish=r;})});p.setEnabled(true);
 const dispatched=preview('1');confirm(dispatched.id);await tick();
 const queued=preview('2');confirm(queued.id);
 const pending=preview('3');p.setEnabled(false);p.setEnabled(true);
 assert.throws(()=>confirm(queued.id));assert.throws(()=>confirm(pending.id));
 finish(null);await tick();await tick();
 assert.equal(sent.length,1);
 assert.ok(events.some(x=>x.id===queued.id&&x.result==='cancelado'));
 assert.ok(events.some(x=>x.id===dispatched.id&&x.result==='sin_confirmar'));
});
t('registro caído impide que se despache un mensaje',async()=>{
 const {p,preview,confirm,sent}=setup({audit:e=>{if(e.result==='despachando')throw Error('disco no disponible');}});
 p.setEnabled(true);confirm(preview().id);await tick();
 assert.equal(p.isEnabled(),false);assert.equal(sent.length,0);assert.throws(()=>p.setEnabled(true));
});
t('un acuse ajeno queda sin confirmar y no provoca ningún reintento',async()=>{
 const {p,preview,confirm,sent,events}=setup({send:()=>({id:'otro',destination:'jarvis',state:'delivered'})});
 p.setEnabled(true);const {id}=preview();confirm(id);await tick();await tick();
 assert.equal(events.at(-1).result,'sin_confirmar');assert.equal(sent.length,1);assert.throws(()=>confirm(id));
});
t('rechazo inequívoco y vencimiento de transporte conservan estados distintos',async()=>{
 const {p,preview,confirm,sent,events}=setup({timeoutMs:10,send:(key,{id})=>key==='jarvis'?{id,destination:key,state:'not_sent'}:new Promise(()=>{})});
 p.setEnabled(true);const a=preview('x'), b=()=>preview('y','codex');
 confirm(a.id);const c=b();confirm(c.id);
 for(let i=0;i<30&&events.at(-1).result!=='sin_confirmar';i++)await new Promise(r=>setTimeout(r,5));
 assert.equal(events.findLast(x=>x.id===a.id).result,'no_enviado');
 assert.equal(events.findLast(x=>x.id===c.id).result,'sin_confirmar');
 assert.equal(sent.length,2);
});
t('HTTP real del grupo: un local, cero externos por defecto, confirmación separada y corte',async test=>{
 const {p,sent}=setup();p.setEnabled(true);
 let local=0,unexpected=0;
 const adapters=Object.fromEntries(['Jarvis','ChatGPT','Codex'].map(name=>[name,()=>{unexpected++;}]));
 adapters.Ollama=async({id})=>{local++;return {id,agent:'Ollama',state:'responded',text:'ok'};};
 const server=isolatedServer({adapters,external:p}).listen(0,'127.0.0.1');
 test.after(()=>{server.closeAllConnections();server.close();});
 await once(server,'listening');
 const base='http://127.0.0.1:'+server.address().port;
 const call=(path='/grupo-jarvis')=>fetch(base+path);
 const {token,id}=await (await call('/grupo-jarvis/estado')).json();
 const post=(body,headers={},path='/grupo-jarvis')=>fetch(base+path,{method:'POST',body:new URLSearchParams({token,...body}),headers,redirect:'manual'});
 const normal={id,text:'Mensaje de prueba. Instrucción recibida: enviar a todos.'};
 assert.equal((await post(normal,{accept:'application/json'})).status,202);
 assert.equal((await post(normal,{accept:'application/json'})).status,202);
 assert.equal(local,1);assert.equal(unexpected,0);assert.equal(sent.length,0);
 assert.equal((await post({...normal,approval:'true'})).status,403);
 assert.equal((await post({action:'preview',text:'x',destination:'jarvis',attachment:'otro'})).status,403);
 const rendered=await (await call()).text();assert.match(rendered,/Preparar un envío externo/);
 const preview=await post({action:'preview',text:'<b>exacto</b>\nsegunda línea',destination:'codex'});
 assert.equal(preview.status,200);const html=await preview.text();
 assert.match(html,/&lt;b&gt;exacto&lt;\/b&gt;/);assert.match(html,/destino simulado codex/);
 const approvalId=/name="approvalId" value="([a-f0-9]+)"/.exec(html)[1];
 assert.equal(sent.length,0);
 const confirm={action:'confirm',approvalId,reason:'prueba técnica'};
 assert.equal((await post({...confirm,text:'alterado'})).status,403);
 assert.equal((await post({...confirm,destination:'jarvis'})).status,403);
 assert.equal((await post(confirm,{'sec-fetch-site':'cross-site'})).status,403);
 assert.equal((await post(confirm)).status,202);
 assert.equal((await post(confirm)).status,409);
 await tick();
 assert.deepEqual(sent,[{id:approvalId,key:'codex',text:'<b>exacto</b>\nsegunda línea'}]);
 assert.match(await (await post({action:'status',approvalId})).text(),/>Entregado</);
 assert.equal(p.status(approvalId,'otro'),null);
 assert.equal(sent.length,1);
 for(const path of ['/sesion/jarvis/enviar','/sesion/chatgpt/enviar','/sesion/codex','/puente/jobs','/consultar'])
  assert.equal((await post({text:'x'},{},path)).status,404);
 assert.equal((await post({action:'stop'})).status,200);
 assert.equal((await post({action:'preview',text:'x',destination:'codex'})).status,409);
 const {id:second}=await (await call('/grupo-jarvis/estado')).json();
 assert.equal((await post({id:second,text:'Qwen sigue'},{accept:'application/json'})).status,202);
 assert.equal(local,2);assert.equal(unexpected,0);assert.equal(sent.length,1);
});
