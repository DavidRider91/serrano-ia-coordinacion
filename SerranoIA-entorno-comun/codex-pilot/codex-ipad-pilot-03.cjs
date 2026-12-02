'use strict';
const fs=require('node:fs'), p=require('node:path'), c=require('node:crypto');
const ID=c.createHash('sha256').update('serrano/test/ipad-ui-03').digest('hex').slice(0,32);
const MARK='SIA-IPAD-CODEX-PILOT-03', URL='/sesion/codex/pilot-03', SUBMIT=URL+'/prueba';
const root=p.join(__dirname,'pilot-enrollment-v2'), queue=p.join(root,'ipad-queue-03');
const ready=p.join(root,'ipad-ready-03.json'), trigger=p.join(root,'ipad-trigger-03.txt');
function readReady(){
 try{const a=JSON.parse(fs.readFileSync(ready,'utf8'));
 if(!/^[a-f0-9]{48}$/.test(a.nonce)||!Number.isSafeInteger(a.until)||Date.now()>=a.until)return null;
 return a;
 }catch{return null;}
}
function submit(nonce){
 const a=readReady();if(!a||a.nonce!==nonce)return false;
 try{fs.writeFileSync(trigger,nonce,{flag:'wx',mode:0o600});}
 catch(e){if(e.code!=='EEXIST')throw e;return fs.readFileSync(trigger,'utf8')===nonce;}
 return true;
}
function status(){
 let b;
 try{if(!fs.existsSync(p.join(queue,ID+'.enc')))return null;
 b=require('./codex-enroll.cjs').openFile(p.join(root,'server-secrets.dpapi'));
 if(b.length!==64)throw Error('invalid credential');
 const item=require('./codex-spool.cjs').openSpool(queue,b.subarray(32)).get(ID);
 if(item?.state==='done'&&typeof item.turnId==='string'&&new RegExp('^[a-z0-9-]{36}$','i').test(item.turnId)&&[MARK,MARK+'.'].includes(item.value))return {state:'done',value:item.value,turnId:item.turnId};
 return {state:item?.state==='queued'||item?.state==='claimed'?item.state:'review'};
 }finally{b?.fill(0);}
}
const headers={'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store, no-cache, must-revalidate','X-Content-Type-Options':'nosniff','Referrer-Policy':'same-origin','Content-Security-Policy':"default-src 'none'; style-src 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'"};
function makeHandler({getReady=readReady, submitRequest=submit, getStatus=status}={}){
 return async function pilot(req,res){
  function page(code,body){
   res.writeHead(code,headers);res.end('<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,user-scalable=no"><meta name="apple-mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-status-bar-style" content="black"><title>Codex · Serrano IA</title><style>a,button,input[type="file"],input[type="submit"],label.chip{box-sizing:border-box;min-width:44px;min-height:44px}a{display:inline-block;padding-top:8px;padding-bottom:8px}button,[role="button"]{cursor:pointer}body{background:#0d1524;color:#f3f6ff;font:18px system-ui,-apple-system,sans-serif;max-width:38rem;margin:2rem auto;padding:0 1rem}a{color:#9bd3ff}button{color:#0d1524;background:#a8d5ff;border:0;border-radius:.5rem;padding:.8rem;font-size:1rem}code{word-wrap:break-word;overflow-wrap:break-word}</style></head><body><h1>Codex</h1>'+body+'<p><a href="/">Volver a Serrano IA</a></p></body></html>');
  }
  if(req.method==='POST'){
   if(!/^application\/x-www-form-urlencoded(?:;|$)/i.test(req.headers['content-type']||''))return page(415,'<p>Formato no admitido.</p>');
   let input='';for await(const x of req){input+=x.toString('utf8');if(Buffer.byteLength(input)>96)return page(413,'<p>La prueba solo admite el formulario original.</p>');}
   const m=/^nonce=([a-f0-9]{48})$/.exec(input);
   if(!m||!submitRequest(m[1]))return page(409,'<p>La prueba no está preparada o ha caducado.</p><p><a href="'+URL+'">Volver a comprobar</a></p>');
   res.writeHead(303,{Location:URL,'Cache-Control':'no-store, no-cache, must-revalidate'});return res.end();
  }
  const s=getStatus(),a=getReady(), refresh='<p><a href="'+URL+'">Comprobar estado</a></p>';
  let body='<p>Prueba de la sesión real de Codex. No envía historial ni archivos adjuntos.</p>';
  if(s?.state==='done')body+='<p>Respuesta verificada: <code>'+s.value+'</code></p><p>Turno: <code>'+s.turnId+'</code></p>';
  else if(s?.state==='review'||(s&&!a))body+='<p>La prueba necesita revisión. No se reenviará automáticamente.</p>'+refresh;
  else if(s)body+='<p>Solicitud en curso.</p>'+refresh;
  else if(a)body+='<form action="'+SUBMIT+'" method="post"><input type="hidden" name="nonce" value="'+a.nonce+'"><button type="submit">Enviar prueba a Codex</button></form>'+refresh;
  else body+='<p>Esperando la ventana de prueba del Lenovo.</p>'+refresh;
  return page(200,body);
 };
}
module.exports={ID,MARK,URL,SUBMIT,root,queue,ready,trigger,readReady,makeHandler};

