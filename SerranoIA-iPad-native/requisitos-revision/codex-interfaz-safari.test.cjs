'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const source=fs.readFileSync(path.resolve(__dirname,'../../SerranoIA-entorno-comun/codex-pilot/codex-ipad-live-client.js'),'utf8');
const id='a'.repeat(32), token='b'.repeat(48);
function harness() {
 const requests=[], timers=new Map(); let seq=0, time=0;
 function element(){return{children:[],textContent:'',disabled:false,offsetHeight:30,
  addEventListener(){}, querySelector(){return null;},
  appendChild(n){this.children.push(n);}, removeChild(n){this.children.splice(this.children.indexOf(n),1);},
  get firstElementChild(){return this.children[0];},get scrollHeight(){return this.children.length*42;}};}
 const area=Object.assign(element(),{getAttribute:()=>id,clientHeight:250,scrollTop:0});
 for(let i=0;i<40;i++)area.appendChild(element());
 const pill={}, notice={}, cancel={disabled:true}, button={disabled:true}, file={disabled:true}, nonce={value:''}, draft={value:'Borrador'};
 const form={elements:{namedItem:n=>n==='nonce'?nonce:draft},querySelector:()=>button,addEventListener(){}};
 const nodes={'chat-lines':area,'chat-notice':notice,'chat-compose':form,'chat-cancel':cancel,adjuntar:file};
 function XHR(){let row;this.open=(method,url)=>{row={method,url};};this.setRequestHeader=(name,value)=>{row.header=[name,value];};this.send=(body)=>{row.body=body;row.reply=(value,code=200)=>{this.status=code;this.responseText=JSON.stringify(value);this.onload();}; row.timeout=()=>this.ontimeout(); requests.push(row);};}
 vm.runInNewContext(source,{document:{getElementById:k=>nodes[k],querySelector:()=>pill,createElement:element},
  window:{setTimeout(fn,ms){timers.set(++seq,{fn,at:time+ms});return seq;},clearTimeout(k){timers.delete(k);}},Date:{now:()=>time},XMLHttpRequest:XHR});
 function tick(){const [k,v]=[...timers].sort((a,b)=>a[1].at-b[1].at)[0];timers.delete(k);time=v.at;v.fn();}
 return{requests,timers,tick,area,draft,pill,notice,button,cancel,file};
}
test('Safari: un solo botón de cancelar para el turno exacto, sin repetir tras perder el acuse',()=>{
 const h=harness();h.tick();
 assert.deepEqual(h.requests.map(r=>r.method),['GET']);assert.equal(h.timers.size,0);
 h.requests[0].reply({id,state:'claimed',phase:'executing',online:true,canCancel:true,cancelNonce:token});
 assert.equal(h.cancel.disabled,false);
 h.cancel.onclick();h.cancel.onclick();assert.equal(h.timers.size,0);
 assert.equal(h.requests.length,2);
 assert.equal(h.requests[1].url,'/sesion/codex/cancelar/'+id);
 assert.equal(h.requests[1].body,'nonce='+token);
 h.requests[1].timeout();h.tick();
 assert.deepEqual(h.requests.map(r=>r.method),['GET','POST','GET']);
 assert.equal(h.requests[2].url,'/sesion/codex/estado/'+id);
 h.requests[2].reply({id,state:'cancelled',phase:'cancelled',online:true,nonce:token,notice:'Mensaje cancelado.'});
 assert.match(h.notice.textContent,/Cancelado/);assert.equal(h.cancel.disabled,true);assert.equal(h.button.disabled,false);
 h.tick();assert.equal(h.requests[3].url,'/sesion/codex/estado/actual');
});
test('Safari: respuesta en texto, cuarenta mensajes y borrador intacto; respeta el scroll manual',()=>{
 const h=harness();h.area.scrollTop=500;h.tick();
 h.requests[0].reply({id,state:'done',phase:'completed',online:true,nonce:token,answer:'<b>Respuesta</b>'});
 assert.equal(h.area.children.length,40);
 assert.equal(h.area.children[39].children[1].textContent,'<b>Respuesta</b>');
 assert.equal(h.area.scrollTop,458);
 assert.equal(h.draft.value,'Borrador');assert.equal(h.button.disabled,false);assert.equal(h.file.disabled,false);
 h.tick();h.requests[1].reply({state:'idle',phase:'idle',online:true,nonce:token});
 assert.equal(h.area.children.filter(x=>x.children[1]?.textContent==='<b>Respuesta</b>').length,1);
});

test('Safari: el sondeo espera tras un fallo y recupera la respuesta sin reenviar',()=>{
 const h=harness();h.tick();
 assert.equal(h.requests.length,1);assert.equal(h.timers.size,0);
 h.requests[0].timeout();
 assert.equal([...h.timers.values()][0].at,4500);
 assert.equal(h.button.disabled,true);
 h.tick();assert.equal(h.timers.size,0);
 h.requests[1].timeout();
 assert.equal([...h.timers.values()][0].at,10500);
 h.tick();
 h.requests[2].reply({id,state:'done',phase:'completed',online:true,nonce:token,answer:'OK'});
 assert.equal(h.button.disabled,false);
 assert.ok([...h.timers.values()].some(t=>t.at===14500));
 assert.deepEqual(h.requests.map(r=>r.method),['GET','GET','GET']);
 assert.ok(h.requests.every(r=>r.url==='/sesion/codex/estado/'+id));
 assert.equal(h.area.children[39].children[1].textContent,'OK');
});
