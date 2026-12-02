const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const {randomUUID,timingSafeEqual} = require('node:crypto');
const html = fs.readFileSync(path.join(__dirname,'index.html'));
const equal = (a,b) => {const x=Buffer.from(a||''), y=Buffer.from(b||'');return x.length===y.length && timingSafeEqual(x,y);};
async function read(req){
 let size=0, chunks=[];
 for await(const c of req){size+=c.length;if(size>32768){const e=new Error('Solicitud demasiado grande');e.status=413;throw e;}chunks.push(c);}
 try{return JSON.parse(Buffer.concat(chunks).toString('utf8'));}catch{const e=new Error('JSON inválido');e.status=400;throw e;}
}
const valid=(s,n)=>typeof s==='string'&&s.trim().length>0&&s.length<=n;
function makeServer({clientToken,workerToken,localAnswer,workspace,ttl=3600000,now=Date.now}){
 if(!valid(clientToken,256)||clientToken.length<32||!valid(workerToken,256)||workerToken.length<32||equal(clientToken,workerToken)) throw Error('Configura dos secretos distintos de 32 caracteres o más.');
 const jobs=new Map();
 let localBusy=false;
 return http.createServer(async(req,res)=>{
  const send=(status,body,type='application/json; charset=utf-8')=>{
    res.writeHead(status,{'Content-Type':type,'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer','Content-Security-Policy':"default-src 'none'; script-src 'self'; connect-src 'self'; style-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'"});
    res.end(type.startsWith('application/json')?JSON.stringify(body):body);
  };
  try{
   const u=new URL(req.url,'http://127.0.0.1');
   if(!/^127\.0\.0\.1:\d+$/.test(req.headers.host||'')|| (req.headers.origin&&req.headers.origin!=='http://'+req.headers.host))return send(403,{error:'Origen no autorizado'});
   if(req.method==='GET'&&u.pathname==='/') return send(200,html,'text/html; charset=utf-8');
   if(req.method==='GET'&&u.pathname==='/app.js')return send(200,fs.readFileSync(path.join(__dirname,'app.js')),'application/javascript; charset=utf-8');
   const worker=u.pathname.startsWith('/worker/');
   if(!equal(req.headers.authorization,'Bearer '+(worker?workerToken:clientToken)))return send(401,{error:'Acceso no autorizado'});
   if(req.method==='POST'&&!/^application\/json(?:\s*;|$)/i.test(req.headers['content-type']||''))return send(415,{error:'Se requiere JSON'});
   for(const [id,job] of jobs)if(now()-job.created>=ttl)jobs.delete(id);
   if(req.method==='POST'&&u.pathname==='/local'){
    const p=await read(req); if(!valid(p?.text,4000))return send(400,{error:'Texto inválido'});
    if(localBusy)return send(429,{error:'Ollama está ocupado'});
    localBusy=true;try{return send(200,{answer:await localAnswer(p.text)});}catch{return send(502,{error:'Ollama no devolvió una respuesta'});}finally{localBusy=false;}
   }
   if(req.method==='POST'&&u.pathname==='/jobs'){
    const p=await read(req);if(!valid(p?.text,4000)||p.confirm!==true)return send(400,{error:'Confirma explícitamente el reenvío'});
    if(workspace)return send(201,workspace.submit({text:p.text,approval:p.confirm}));
    if(jobs.size>=30)return send(429,{error:'Cola temporal llena'});
    const job={id:randomUUID(),text:p.text,state:'queued',created:now(),result:null};jobs.set(job.id,job);
    return send(201,{id:job.id,state:job.state});
   }
   const view=u.pathname.match(/^\/jobs\/([a-f0-9-]{36})$/);
   if(req.method==='GET'&&view){
    if(workspace){const s=workspace.status(view[1]);return s?send(200,s):send(404,{error:'Encargo no encontrado'});} const j=jobs.get(view[1]);return j?send(200,{id:j.id,state:j.state,result:j.result}):send(404,{error:'Encargo no encontrado o caducado'});
   }
   if(req.method==='POST'&&u.pathname==='/worker/claim'){
    const j=[...jobs.values()].find(j=>j.state==='queued');
    if(!j)return send(200,{job:null}); j.state='running';return send(200,{job:{id:j.id,text:j.text}});
   }
   const done=u.pathname.match(/^\/worker\/jobs\/([a-f0-9-]{36})$/);
   if(req.method==='POST'&&done){
    const j=jobs.get(done[1]);if(!j)return send(404,{error:'Encargo no encontrado o caducado'});
    if(j.state!=='running')return send(409,{error:'El resultado ya se registró o no se reclamó el encargo'});
    const p=await read(req);if(!valid(p?.result,4000)||!['done','failed'].includes(p.state))return send(400,{error:'Resultado inválido'});
    if(jobs.get(j.id)!==j||now()-j.created>=ttl)return send(404,{error:'Encargo no encontrado o caducado'});
    if(j.state!=='running')return send(409,{error:'El resultado ya se registró'});
    j.state=p.state;j.result=p.result;j.text=null;return send(200,{id:j.id,state:j.state});
   }
   return send(404,{error:'Ruta no disponible'});
  } catch(e){if(!res.headersSent&&!res.destroyed)send(e.status||500,{error:e.status?e.message:'Error interno'});}
 });
}
async function ollama(text){
 const resp=await fetch('http://127.0.0.1:11434/api/generate',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({model:'qwen3.5:4b-q4_K_M',prompt:text,stream:false,think:false,options:{num_ctx:1024,num_predict:120}}),signal:AbortSignal.timeout(150000)});
 if(!resp.ok)throw Error('Ollama no disponible');
 const answer=(await resp.json()).response;
 if(!valid(answer,10000))throw Error('Respuesta no válida');
 return answer;
}
if(require.main===module){
 const port=Number(process.env.SERRANO_BRIDGE_PORT||12785);
 if(!Number.isInteger(port)||port<1024||port>65535)throw Error('Puerto de prueba no válido');
 makeServer({clientToken:process.env.SERRANO_BRIDGE_CLIENT,workerToken:process.env.SERRANO_BRIDGE_WORKER,localAnswer:ollama}).listen(port,'127.0.0.1',()=>console.log('Puente de prueba local en 127.0.0.1:'+port));
}
module.exports={makeServer,ollama};
