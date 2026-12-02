'use strict';
const http=require('node:http');
const {timingSafeEqual}=require('node:crypto');

const idOK=x=>typeof x==='string'&&/^[0-9a-f]{32}$/.test(x);
const turnOK=x=>typeof x==='string'&&/^[A-Za-z0-9_-]{1,128}$/.test(x);
const textOK=x=>typeof x==='string'&&x.trim()&&Buffer.byteLength(x)<=20000;
function equal(a,b){
 const x=Buffer.from(typeof a==='string'?a:''),y=Buffer.from(b);
 return x.length===y.length&&timingSafeEqual(x,y);
}
async function body(req){
 const chunks=[];let size=0;
 for await(const chunk of req){
  size+=chunk.length;if(size>24576)throw Object.assign(new Error('too large'),{status:413});
  chunks.push(chunk);
 }
 try{return JSON.parse(Buffer.concat(chunks).toString('utf8'));}catch{throw Object.assign(new Error('invalid JSON'),{status:400});}
}
function createWorkerServer({spool,workerToken,peer,hostHeader,threadId}){
 if(!/^[0-9a-f]{64}$/.test(workerToken)||!peer||!hostHeader||!turnOK(threadId))throw Error('invalid configuration');
 const server=http.createServer({requestTimeout:10000,headersTimeout:5000},async(req,res)=>{
  const reply=(status,obj)=>{
   if(res.destroyed)return;
   res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});
   res.end(JSON.stringify(obj));
  };
  if(req.socket.remoteAddress!==peer||req.headers.host!==hostHeader||req.headers.origin)return reply(403,{error:'forbidden'});
  if(!equal(req.headers.authorization,'Bearer '+workerToken))return reply(401,{error:'unauthorized'});
  if(req.method!=='POST')return reply(405,{error:'method'});
  if(req.headers['content-type']!=='application/json')return reply(415,{error:'content type'});
  const method=req.url;
  if(!['/v1/claim','/v1/receipt','/v1/complete','/v1/uncertain'].includes(method))return reply(404,{error:'not found'});
  try {
   const data=await body(req);
   if(data===null||typeof data!=='object'||Array.isArray(data)||data.threadId!==threadId)return reply(400,{error:'invalid thread'});
   if(method==='/v1/claim'){
    const r=spool.claim();
    return reply(200,{job:r?{id:r.id,lease:r.lease,prompt:r.prompt,threadId}:null});
   }
   if(!idOK(data.id)||!idOK(data.lease))return reply(400,{error:'invalid job'});
   const r=spool.get(data.id);
   if(!r||!equal(data.lease,r.lease||''))return reply(409,{error:'unexpected job'});
   if(method==='/v1/receipt'){
    if(!turnOK(data.turnId))return reply(400,{error:'invalid turn'});
    spool.recordTurn(data.id,data.lease,data.turnId);
   }else if(method==='/v1/complete'){
    if(!turnOK(data.turnId)||!textOK(data.result)||data.status!=='completed')return reply(400,{error:'invalid completion'});
    spool.reconcile(data.id,data.turnId,data.result);
   }else{
    if(r.state==='done')return reply(409,{error:'already complete'});
    spool.settle(data.id,data.lease,'uncertain','Worker could not verify completion');
   }
   return reply(200,{id:data.id,state:spool.get(data.id).state});
  }catch(e){return reply(e.status||409,{error:e.status?'invalid request':'operation not applied'});}
 });
 server.maxHeadersCount=24;
 server.maxRequestsPerSocket=40;
 return server;
}
module.exports={createWorkerServer};
