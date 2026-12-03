'use strict';
const test=require('node:test'), A=require('node:assert/strict'), {Readable}=require('node:stream');
const old=process.env.SALA_BASELINE&&require(require('node:path').resolve(process.env.SALA_BASELINE,'sala-cuatro-conexiones.cjs'));
const fixed=require('./sala-cuatro-conexiones.cjs');
const {createGroupPage}=require('./grupo-web.cjs');
const nonce='a'.repeat(48), text='Responde solo OK';
const finish=(r,s,b)=>{r.writeHead(s);r.end(b);};
function make(mod,gate=()=>true){
 const calls=[],entries=[];
 const pilot=mod.createFourAgentPilot({jarvisRoute:'fixture',codexRoute:'fixture',journal:{entries,append:x=>entries.push(x)},isAllowed:gate,
 chatgptHandler:async(q,r)=>{if(q.url.endsWith('/enviar')){calls.push('chatgpt');q[Symbol.for('serrano.groupSend')].markStarted();return finish(r,202,'');} if(q.url.includes('/estado/'))return finish(r,200,'{"state":"completado","text":"OK"}');finish(r,200,'<div data-availability="abierto"><input type="hidden" id="token" value="'+nonce+'"></div>');},
 jarvisGroupHandler:async(q,r)=>{if(q.url.endsWith('/enviar')){const allowed=q[Symbol.for('serrano.groupDelivery.v1')].claim(text);if(!allowed)return finish(r,409,'');calls.push('jarvis');return finish(r,202,JSON.stringify({id:nonce.slice(0,32)}));}if(q.url.includes('/estado/'))return finish(r,200,'{"state":"done","answer":"OK"}');finish(r,200,'<div data-ready="1"><input name="nonce" value="'+nonce+'"></div>');},
 codexGroupDestination:{async send(x){if(!x.canStart())return null;calls.push('codex');x.markStarted();return {id:x.id,destination:'codex',state:'delivered',text:'OK'};}}});
 pilot.setEnabled(true,nonce); return {pilot,calls,entries};
}
const destinations=['chatgpt','jarvis','codex'];
const prepare=(pilot,s)=>pilot.previewSet({text:s,destinationKeys:destinations,requester:'fixture'});
const confirm=(pilot,ds)=>ds.forEach(({id})=>pilot.confirm({id,approver:'fixture',reason:'Prueba'}));
async function drain(pilot,ds){for(let i=0;i<100;i++){if(ds.every(d=>['no_enviado','entregado','sin_confirmar'].includes(pilot.status(d.id,'fixture'))))return ds.map(d=>pilot.status(d.id,'fixture')); await new Promise(r=>setTimeout(r,5));}throw Error('timeout');}
test('original permite aprobar texto distinto y devuelve tres No enviado',{skip:!old},async()=>{const {pilot,calls}=make(old);const ds=prepare(pilot,'OK');confirm(pilot,ds);A.deepEqual(await drain(pilot,ds),Array(3).fill('no_enviado'));A.deepEqual(calls,[]);});
test('la copia bloquea el texto distinto antes de preparar aprobaciones',()=>{const {pilot,calls,entries}=make(fixed);A.throws(()=>prepare(pilot,'OK'),RangeError);A.throws(()=>pilot.preview({text:'Responde solo OK ',destination:'chatgpt',requester:'fixture'}),RangeError);A.deepEqual(calls,[]);A.equal(entries.filter(x=>x.destination).length,0);});
test('el texto exacto llega a tres transportes simulados solo tras aprobar cada destino',async()=>{const {pilot,calls}=make(fixed);const ds=prepare(pilot,text);await new Promise(r=>setImmediate(r));A.deepEqual(calls,[]);confirm(pilot,ds);A.deepEqual(await drain(pilot,ds),Array(3).fill('entregado'));A.deepEqual(calls,destinations);});
test('el texto exacto no anula el corte de envios',async()=>{const {pilot,calls}=make(fixed,()=>false);const ds=prepare(pilot,text);confirm(pilot,ds);A.deepEqual(await drain(pilot,ds),Array(3).fill('no_enviado'));A.deepEqual(calls,[]);});
test('Safari recibe texto prellenado y aviso concreto si el texto guardado difiere',async()=>{
 const {pilot,entries}=make(fixed);
 const page=createGroupPage({external:pilot,principal:'fixture',adapters:{Ollama:async()=>({agent:'Ollama',state:'responded',text:'OK'})}});
 const request=async(form,url='/grupo-jarvis')=>{let out={};const q=Object.assign(Readable.from(form?[Buffer.from(new URLSearchParams(form).toString())]:[]),{method:form?'POST':'GET',url,headers:form?{'content-type':'application/x-www-form-urlencoded'}:{}});const r={writeHead(code,h){out={code,h};},end(body){out.body=String(body||'');}};await page(q,r,(res,title,body,code=200)=>finish(res,code,body),s=>String(s));return out;};
 const front=await request();A.match(front.body,/<textarea[^>]+data-pilot-draft="1" autocorrect="off" autocapitalize="off" spellcheck="false">Responde solo OK<\/textarea>/);
 const token=/name="token" value="([^"]+)"/.exec(front.body)[1],id=/name="id" value="([^"]+)"/.exec(front.body)[1];
 const wrong=await request({token,id,text:'OK'});A.equal(wrong.code,303);
 const rejected=await request({token,action:'preview_round',roundId:id});A.equal(rejected.code,422);A.match(rejected.body,/No se ha preparado/);
 A.equal(entries.filter(x=>x.destination).length,0);
});