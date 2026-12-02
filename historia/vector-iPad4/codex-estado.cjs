'use strict';
const fs=require('node:fs'),path=require('node:path');
const headers={'Cache-Control':'no-store, no-cache, must-revalidate','X-Content-Type-Options':'nosniff','Content-Security-Policy':"default-src 'none'; script-src 'self'; style-src 'self'; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'",'Referrer-Policy':'no-referrer'};
const base='/pruebas/vector-codex';
const assets={
 [base+'/']: ['codex-estado.html','text/html'],
 [base+'/cliente.js']: ['codex-estado.js','application/javascript'],
 [base+'/ui.css']: ['codex-estado.css','text/css']
};
function handle(req,res,direct){
 const asset=Object.hasOwn(assets,req.url)?assets[req.url]:null, state=req.url===base+'/estado';
 if(!asset&&!state)return false;
 function reply(code,type,content){res.writeHead(code,{...headers,'Content-Type':type+'; charset=utf-8',...(code===405?{Allow:'GET'}:{})});res.end(content);return true;}
 if(req.method!=='GET')return reply(405,'application/json','{"error":"method"}');
 if(state){
   try{return reply(200,'application/json',JSON.stringify({online:!!direct&&direct.isOnline()===true}));}
   catch{return reply(503,'application/json','{"online":false}');}
 }
 try{return reply(200,asset[1],fs.readFileSync(path.join(__dirname,asset[0])));}
 catch{return reply(503,'text/plain','Copia de prueba no disponible.');}
}
module.exports={handle};