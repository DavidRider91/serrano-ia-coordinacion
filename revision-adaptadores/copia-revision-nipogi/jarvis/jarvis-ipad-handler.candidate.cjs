'use strict';
const {randomBytes,timingSafeEqual}=require('node:crypto');
const {prepare}=require('./jarvis-slack-contract.cjs');
const GROUP_DELIVERY=Symbol.for('serrano.groupDelivery.v1');
const {render,js}=require('./jarvis-ipad-candidate.cjs');
const noCache={'Cache-Control':'no-store, no-cache, must-revalidate','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer'};
function equal(a,b){return typeof a==='string'&&typeof b==='string'&&a.length===b.length&&timingSafeEqual(Buffer.from(a),Buffer.from(b));}
function nonce(){return randomBytes(24).toString('hex');}
function createHandler({authorized,expectedOrigin,transport=null,recover=null}){
 if(typeof authorized!=='function'||typeof expectedOrigin!=='string')throw TypeError('Guard required');
 let formNonce=nonce();
 const jobs=new Map();
 let active=null,last=null;
 function browser(req){return /(?:^|[,\s])text\/html(?:[,;\s]|$)/i.test(req.headers.accept||'');}
 const send=(res,code,body,type='application/json; charset=utf-8')=>{res.writeHead(code,{...noCache,'Content-Type':type});res.end(typeof body==='string'?body:JSON.stringify(body));};
 function clean() {
   const now=Date.now();
   for(const [k,item] of jobs)if(item.expires<now&&k!==active)jobs.delete(k);
 }
 return async function(req,res){
  if(!authorized(req))return send(res,403,{error:'Acceso no autorizado'});
  const route=req.url;
  if(req.method==='GET'&&route==='/sesion/jarvis'){
    clean();
    let previous=last&&jobs.has(last)?{id:last,...jobs.get(last)}:null;
    if(recover&&(!previous||previous.state==='failed'))previous=(await recover(previous?.id))||previous;
    return send(res,200,render(formNonce,!!transport&&!active,previous,{rows:[...jobs].map(([id,row])=>({id,...row}))}),'text/html; charset=utf-8');
  }
  if(req.method==='GET'&&route==='/sesion/jarvis/cliente.js')return send(res,200,js,'application/javascript; charset=utf-8');
  if(req.method==='GET'&&/^\/sesion\/jarvis\/estado\/[a-f0-9]{32}$/.test(route)){
    clean();
    const job=route.slice(-32);
    let item=jobs.get(job);
    if(recover&&(!item||item.state==='failed')){const restored=await recover(job);if(restored)item=restored;}
    if(!item)return send(res,404,{error:'Mensaje no encontrado'});
    if(browser(req))return send(res,200,render(formNonce,!!transport&&!active,{id:job,...item},{refresh:true,rows:jobs.has(job)?[...jobs].map(([id,row])=>({id,...row})):[]}),'text/html; charset=utf-8');
    if(item.state==='done')return send(res,200,{state:'done',answer:item.answer,nonce:formNonce});
    return send(res,200,{state:item.state});
  }
  if(req.method!=='POST'||route!=='/sesion/jarvis/enviar')return send(res,404,{error:'Ruta no encontrada'});
  if(!transport)return send(res,503,{error:'Conexión pendiente'});
  if(req.headers.origin&&req.headers.origin!==expectedOrigin)return send(res,403,{error:'Origen no autorizado'});
  if(!/^application\/x-www-form-urlencoded(?:;|$)/i.test(req.headers['content-type']||''))return send(res,415,{error:'Formato no admitido'});
  let n=0;const chunks=[];
  for await(const b of req){n+=b.length;if(n>7000)return send(res,413,{error:'Texto demasiado largo'});chunks.push(b);}
  const q=new URLSearchParams(Buffer.concat(chunks).toString('utf8'));
  if(q.getAll('nonce').length!==1||q.getAll('texto').length!==1||[...q.keys()].some(k=>k!=='nonce'&&k!=='texto'))return send(res,400,{error:'Campos no válidos'});
  const submitted=q.get('nonce');
  if(!/^[a-f0-9]{48}$/.test(submitted||'')||!equal(formNonce,submitted))return send(res,409,{error:'Solicitud ya procesada o caducada'});
  if(active)return send(res,409,{error:'Hay una solicitud en curso'});
  let packet;
  const approved=req[GROUP_DELIVERY];
  const exact=q.get('texto');
  if(approved&&(approved.destination!=='jarvis'||typeof approved.claim!=='function'))return send(res,403,{error:'Destino no autorizado'});
  try {packet=prepare(exact);} catch {return send(res,400,{error:'Texto no válido'});}
  clean();
  if(jobs.size>=16)return send(res,503,{error:'Inténtalo más tarde'});
  formNonce=nonce();
  active=packet.intent.key;
  const item={expires:Date.now()+600000,state:'pending',question:q.get('texto').trim()};last=active;
  jobs.set(active,item);
  if(browser(req)){res.writeHead(303,{...noCache,Location:'/sesion/jarvis/estado/'+active});res.end();}
  else send(res,202,{id:active});
  try {
   const answer=await transport(packet,approved ? () => approved.claim(exact===exact.trim()?exact:null) : undefined);
   if(typeof answer!=='string'||!answer.trim()||Buffer.byteLength(answer,'utf8')>6000)throw Error('Respuesta inválida');
   item.state='done';item.answer=answer;
  } catch {item.state='failed';}
  finally {active=null;}
 };
}
module.exports={createHandler};
