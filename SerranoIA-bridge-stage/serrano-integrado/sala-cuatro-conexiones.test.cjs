'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {createFourAgentPilot}=require('./sala-cuatro-conexiones.cjs');
const {GROUP_DELIVERY}=require('./grupo-destinos.cjs');
const nonce='a'.repeat(48), job='b'.repeat(32), id='c'.repeat(48);
const turn=()=>new Promise(r=>setImmediate(r));
function capture(res,code,body){res.writeHead(code);res.end(body);}
function setup(){
 const hits=[],entries=[];
 const journal={entries, append:m=>entries.push(m)};
 const approvals=new Set(['chatgpt','jarvis','codex']);
 const chatgptHandler=async(req,res)=>{
  if(req.method==='POST'){
   const d=req[Symbol.for('serrano.groupSend')];if(!d.allowed())return capture(res,403,'');
   d.markStarted();hits.push('chatgpt');return capture(res,202,'');
  }
  if(req.url.includes('/estado/'))return capture(res,200,JSON.stringify({state:'completado',text:'OK'}));
  return capture(res,200,'<i data-availability="abierto"></i><input type="hidden" id="token" value="'+nonce+'">');
 };
 const jarvisGroupHandler=async(req,res)=>{
  if(req.method==='POST'){
   if(!req[GROUP_DELIVERY].claim('Responde solo OK'))return capture(res,403,'');
   hits.push('jarvis');return capture(res,202,JSON.stringify({id:job}));
  }
  if(req.url.includes('/estado/'))return capture(res,200,JSON.stringify({state:'done',answer:'OK'}));
  return capture(res,200,'<i data-ready="1"></i><input name="nonce" value="'+nonce+'">');
 };
 const codexGroupDestination={async send({id,text,canStart,markStarted}){
  assert.equal(text,'Responde solo OK');if(!canStart())return null;
  markStarted();hits.push('codex');return {id,destination:'codex',state:'delivered',text:'OK'};
 }};
 const deps={journal,chatgptHandler,jarvisGroupHandler,jarvisRoute:'Canal ficticio',codexGroupDestination,codexRoute:'Sesión ficticia',isAllowed:x=>approvals.has(x)};
 const pilot=createFourAgentPilot(deps);
 return {hits,pilot,entries,approvals,deps};
}
const prev=(p,k,text='Responde solo OK')=>p.preview({text,destination:k,requester:'dueño'});
const confirm=(p,d)=>p.confirm({id:d.id,approver:'dueño',reason:'prueba'});
test('el piloto queda cerrado y muestra los destinos concretos sin tocar transportes',()=>{
 const {pilot,hits,deps}=setup();
 assert.throws(()=>createFourAgentPilot({...deps,jarvisRoute:''}));
 assert.throws(()=>prev(pilot,'jarvis'));
 assert.deepEqual(pilot.choices().map(x=>x.label),['ChatGPT','Jarvis vía Slack: Canal ficticio','Codex: Sesión ficticia']);
 assert.deepEqual(hits,[]);
});
test('el candidato conecta las tres salidas externas y conserva recibos separados',async()=>{
 const {pilot,hits,entries}=setup();pilot.setEnabled(true,id);
 const drafts=pilot.previewSet({text:'Responde solo OK',destinationKeys:['chatgpt','jarvis','codex'],requester:'dueño'});
 for(const d of drafts)confirm(pilot,d);
 for(let i=0;i<50&&hits.length<3;i++)await turn();
 await turn();
 assert.deepEqual(hits,['chatgpt','jarvis','codex']);
 assert.deepEqual(drafts.map(d=>pilot.answer(d.id,'dueño')),['OK','OK','OK']);
 assert.equal(JSON.stringify(entries).includes('Responde solo OK'),false);
});
test('no sale un texto distinto ni un destino revocado',async()=>{
 const {pilot,hits,approvals}=setup();pilot.setEnabled(true,id);
 const a=prev(pilot,'chatgpt','otro texto');confirm(pilot,a);await turn();
 const b=prev(pilot,'jarvis');confirm(pilot,b);approvals.delete('jarvis');await turn();
 assert.equal(pilot.status(a.id,'dueño'),'no_enviado');
 assert.equal(pilot.status(b.id,'dueño'),'no_enviado');
 assert.deepEqual(hits,[]);
});
