'use strict';
const {test}=require('node:test'),a=require('node:assert/strict'),{runInNewContext}=require('node:vm'),fs=require('node:fs'),path=require('node:path'),http=require('node:http'),os=require('node:os');
const {createPage,match,threadId}=require('./codex-dedicated-live-gateway.cjs'),{openSpool}=require('./codex-dedicated-spool.cjs');
test('status reads the exact existing message, never sends it, and restores the form only when ready',async t=>{
 const d=fs.mkdtempSync(path.join(os.tmpdir(),'sia-live-'));
 const spool=openSpool(d,Buffer.alloc(32,8));let now=1000000,last=now;
 const page=createPage({spool,lastSeen:()=>last,now:()=>now});
 const s=http.createServer((q,r)=>{if(!match(q.method,q.url)||q.headers.authorization!=='Bearer fixture')return r.writeHead(403).end();page(q,r).catch(()=>r.writeHead(500).end());});
 await new Promise((r,j)=>s.once('error',j).listen(0,'127.0.0.1',r));t.after(()=>s.close());
 const base='http://127.0.0.1:'+s.address().port+'/sesion/codex',id='a'.repeat(32),h={Authorization:'Bearer fixture'};
 const get=p=>fetch(base+p,{headers:h});
 spool.put(id,JSON.stringify({message:'Hola'}));
 const pageResult=await get('');const html=await pageResult.text();
 a.match(pageResult.headers.get('content-security-policy'),/script-src 'self'; connect-src 'self'/);
 a.match(html,new RegExp('data-pending="'+id+'"'));a.match(html,/actualizar\.js/);a.doesNotMatch(html,/Recarga esta página/);
 a.equal((await fetch(base+'/estado/'+id)).status,403);
 a.equal((await get('/estado/otro')).status,403);
 a.equal((await get('/estado/'+'b'.repeat(32))).status,404);
 a.equal((await get('/actualizar.js')).status,200);
 const pending=await (await get('/estado/'+id)).json();a.equal(pending.state,'queued');a.equal(pending.nonce,'');a.equal(pending.answer,undefined);a.equal(spool.recent().length,1);
 const row=spool.claim();spool.recordTurn(id,row.lease,'turn-live-test');
 spool.reconcile(id,'turn-live-test','<b>Respuesta</b>');
 now+=13000;
 const finished=await (await get('/estado/'+id)).json();a.equal(finished.answer,'<b>Respuesta</b>');a.equal(finished.nonce,'');
 last=now;const active=await (await get('/estado/actual')).json();a.match(active.nonce,/^[a-f0-9]{48}$/);a.equal(active.answer,undefined);
 a.equal(spool.recent().length,1);a.match(threadId,/^[0-9a-f-]{36}$/);
});
test('Safari client polls only GET, appends once safely, keeps the form, and stops',()=>{
 const id='a'.repeat(32),timers=[],calls=[],responses=[{state:'claimed',online:true,nonce:'',notice:'Esperando'},{state:'done',online:false,nonce:'',answer:'<b>Texto</b>',notice:'Respuesta'},{state:'idle',online:true,nonce:'b'.repeat(48),notice:'Puedes escribir'}];
 function elem(){return{children:[],appendChild(n){this.children.push(n);}};}
 const area=Object.assign(elem(),{getAttribute:()=>id}),notice={},pill={},nonce={value:''},button={disabled:true},file={disabled:true},draft={value:'Borrador'};
 const form={elements:{namedItem:n=>n==='nonce'?nonce:draft},querySelector:()=>button};
 const nodes={'chat-lines':area,'chat-notice':notice,'chat-compose':form,adjuntar:file};
 const document={getElementById:k=>nodes[k],querySelector:()=>pill,createElement:elem};
 function XHR(){this.open=(m,p)=>calls.push([m,p]);this.send=()=>{this.status=200;this.responseText=JSON.stringify(responses.shift());this.onload();};}
 runInNewContext(fs.readFileSync(path.join(__dirname,'codex-ipad-live-client.js'),'utf8'),{document,window:{setTimeout:f=>timers.push(f)},XMLHttpRequest:XHR});
 while(timers.length)timers.shift()();
 a.deepEqual(calls,[['GET','/sesion/codex/estado/'+id],['GET','/sesion/codex/estado/'+id],['GET','/sesion/codex/estado/actual']]);
 a.equal(area.children.length,1);a.equal(area.children[0].children[1].textContent,'<b>Texto</b>');
 a.equal(draft.value,'Borrador');a.equal(button.disabled,false);a.equal(file.disabled,false);a.equal(pill.textContent,'Online');a.equal(timers.length,0);
});