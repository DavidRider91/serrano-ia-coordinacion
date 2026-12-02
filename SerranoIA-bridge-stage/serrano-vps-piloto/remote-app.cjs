'use strict';
const http=require('node:http');
const {randomBytes,timingSafeEqual}=require('node:crypto');
const {listenHistory}=require('../serrano-integrado/history-chat.cjs');
const origin='https://example.invalid';
function route(m,u){
 if(m==='GET')return /^\/(?:sesion\/ollama(?:\?chat=[a-f0-9]{48})?|cliente\.js|estado\/[a-f0-9]{48}|\?(?:formulario=caducado|consulta=ocupada))?$/.test(u);
 return m==='POST'&&u==='/consultar';
}
async function start({secret,port=18447,fixture}){
 if(!/^[a-f0-9]{64}$/.test(secret||''))throw Error('Missing relay authentication');
 const key=randomBytes(32).toString('hex');
 const history=Object.freeze({read:()=>null,list:()=>[],save:()=>{},addAttachment:()=>{throw Error('Remote storage disabled');}});
 const ui=await listenHistory({history,key,fixture});
 const target='127.0.0.1:'+ui.address().port;
 const app=http.createServer({maxHeaderSize:8192,requestTimeout:30000},(req,res)=>{
  const reply=(status,msg,extra={})=>{res.writeHead(status,{'content-type':'text/plain; charset=utf-8','cache-control':'no-store','x-content-type-options':'nosniff',...extra});res.end(msg);};
  const h=req.headers,supplied=Buffer.from(String(h['x-serrano-relay-key']||''));
  if(req.socket.remoteAddress!=='127.0.0.1'||h.host!=='127.0.0.1:'+app.address().port||supplied.length!==64||!timingSafeEqual(supplied,Buffer.from(secret)))return reply(403,'Acceso restringido.');
  if(!route(req.method,req.url))return reply(404,'Ruta no disponible en el acceso remoto.');
  if(req.url==='/')return reply(303,'',{'location':'/sesion/ollama'});
  const out={host:target,'x-serrano-proxy':key};
  if(req.method==='POST'){
   if(h['sec-fetch-site']==='cross-site'||(h.origin&&h.origin!==origin)||(h.referer&&!h.referer.startsWith(origin+'/'))||(!h.origin&&!h.referer))return reply(403,'Origen no autorizado.');
   const len=Number(h['content-length']);
   if(h['transfer-encoding']||!Number.isSafeInteger(len)||len<1||len>32768)return reply(413,'El acceso remoto solo admite consultas cortas.');
   if(!/^(?:application\/x-www-form-urlencoded(?:;|$)|multipart\/form-data\s*;)/i.test(h['content-type']||''))return reply(415,'Formato no admitido.');
   if(/^multipart/i.test(h['content-type'])){
    (async()=>{let parts=[],size=0;for await(const p of req){size+=p.length;if(size>32768)return reply(413,'Consulta demasiado larga.');parts.push(p);}
    const form=await new Request('http://127.0.0.1/',{method:'POST',headers:{'content-type':h['content-type']},body:Buffer.concat(parts)}).formData();
    const p=new URLSearchParams();for(const [k,v] of form){if(k==='attachment'){if(typeof v!=='object'||v.size!==0)return reply(400,'Adjuntos no habilitados en el acceso remoto.');}else if(['q','token','chat','async'].includes(k)&&typeof v==='string'&&!p.has(k))p.set(k,v);else return reply(400,'Formulario no admitido.');}
    const data=Buffer.from(p.toString());forward(data,'application/x-www-form-urlencoded');})().catch(()=>{if(!res.headersSent)reply(400,'Formulario no admitido.');});return;
   }
  }
  forward();
  function forward(data,type){
   if(req.method==='POST'){out.origin='http://'+target;out['content-type']=type||h['content-type'];out['content-length']=data?data.length:Number(h['content-length']);}
   const upstream=http.request({hostname:'127.0.0.1',port:ui.address().port,path:req.url,method:req.method,headers:out,timeout:250000},r=>{
    const rh={...r.headers,'cache-control':'no-store','referrer-policy':'same-origin'};
    if(rh.location&&!route('GET',rh.location)){r.resume();return reply(502,'Redirección no admitida.');}
    for(const k of ['connection','keep-alive','transfer-encoding','set-cookie'])delete rh[k];res.writeHead(r.statusCode,rh);r.pipe(res);
   });
   upstream.on('timeout',()=>upstream.destroy());upstream.on('error',()=>{if(!res.headersSent)reply(502,'El puente local no responde.');else res.destroy();});
   res.on('close',()=>{if(!res.writableEnded)upstream.destroy();});if(data)upstream.end(data);else req.pipe(upstream);
  }
 });
 await new Promise((ok,fail)=>{app.once('error',fail);app.listen(port,'127.0.0.1',ok);}).catch(e=>{ui.close();throw e;});
 app.on('close',()=>ui.close());return app;
}
if(require.main===module)start({port:18445,secret:require('node:fs').readFileSync(require('node:path').join(__dirname,'remote-private','relay.key'),'utf8').trim()}).then(()=>console.log('SERRANO_REMOTE_READY')).catch(()=>{process.exitCode=1;});
module.exports={start,route};
