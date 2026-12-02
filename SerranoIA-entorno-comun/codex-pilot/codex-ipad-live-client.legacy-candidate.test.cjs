
'use strict';
const fs=require('node:fs');
const vm=require('node:vm');
const assert=require('node:assert/strict');
const test=require('node:test');
const src=fs.readFileSync(require('node:path').join(__dirname,'codex-ipad-live-client.legacy-candidate.js'),'utf8');
const internal=process.binding('natives')['internal/deps/acorn/acorn/dist/acorn'];
const embedded={};vm.runInNewContext(internal,{exports:embedded,module:{exports:embedded}});
test('client syntax is ES5 and disallowed modern APIs are absent',()=>{
  embedded.parse(src,{ecmaVersion:5});
  assert.doesNotMatch(src,/\b(?:let|const|Promise|fetch)\b|=>|[\x60]|\.includes\s*\(/);
});
const id='d'.repeat(32),token='f'.repeat(48);
function harness(opts={}) {
  let seq=0,now=0; const timers=new Map(), listeners={}, requests=[];
  class N {
    constructor(){this.children=[];this.handlers={};this.scrollTop=0;this.clientHeight=100;this.offsetHeight=50;this.disabled=false;}
    get scrollHeight(){return this.children.length*62;}
    addEventListener(k,f){this.handlers[k]=f;}
    appendChild(n){this.children.push(n);return n;}
    removeChild(n){this.children.splice(this.children.indexOf(n),1);}
    querySelector(){return null;}
  }
  const area=new N(),notice=new N(),pill=new N(),form=new N(),send=new N(),cancel=new N(),nonce=new N(),draft={value:''};
  area.getAttribute=()=>opts.pending===false?'':id;
  for(let i=0;i<(opts.lines||0);i++)area.appendChild(new N());
  form.elements={namedItem:k=>k==='nonce'?nonce:draft};form.querySelector=()=>send;
  const table={'chat-lines':area,'chat-notice':notice,'chat-compose':form,'chat-cancel':cancel};
  const document={getElementById:k=>table[k]||null,querySelector:()=>pill,createElement:()=>new N()};
  let failOnce=!!opts.fail;
  class X {
    open(method,path){if(failOnce){failOnce=false;throw new Error('test');}this.method=method;this.path=path;}
    setRequestHeader(k,v){this.header=[k,v];}
    send(body){this.body=body;requests.push(this);}
    abort(){this.aborted=true;if(this.onabort)this.onabort();}
    response(status,body){this.status=status;this.responseText=JSON.stringify(body);this.readyState=4;if(this.onreadystatechange)this.onreadystatechange();}
  }
  const window={setTimeout(fn,ms){timers.set(++seq,{fn,t:now+ms});return seq;},clearTimeout(i){timers.delete(i);},addEventListener(k,fn){listeners[k]=fn;}};
  vm.runInNewContext(src,{document,window,XMLHttpRequest:X,Date:{now:()=>now},Math,JSON,encodeURIComponent});
  function advance(ms){const then=now+ms;while(1){const due=[...timers].filter(([,v])=>v.t<=then).sort((a,b)=>a[1].t-b[1].t)[0];if(!due)break;now=due[1].t;timers.delete(due[0]);due[1].fn();}now=then;}
  return {advance,requests,area,notice,pill,cancel,send,nonce,listeners};
}
const queued={id,online:true,state:'queued',phase:'thinking',canCancel:true,cancelNonce:token};
test('slow poll is not overlapped and cancel waits for the active GET',()=>{
  const h=harness();h.advance(1500);assert.equal(h.requests.length,1);
  h.advance(5000);assert.equal(h.requests.length,1);
  h.requests[0].response(200,queued);assert.equal(h.cancel.disabled,false);
  h.advance(1500);assert.equal(h.requests.length,2);
  h.cancel.onclick();assert.equal(h.requests.length,2);
  h.requests[1].response(200,queued);assert.equal(h.requests.length,3);
  assert.equal(h.requests[2].method,'POST');
  assert.equal(h.requests[2].path,'/sesion/codex/cancelar/'+id);
  assert.equal(h.requests[2].body,'nonce='+token);
  h.requests[2].response(200,{online:true,state:'cancelled',phase:'cancelled',nonce:token});
  assert.match(h.notice.textContent,/Cancelado/);assert.equal(h.send.disabled,false);
  h.advance(4000);assert.equal(h.requests[3].path,'/sesion/codex/estado/actual');
});
test('timeout aborts, backoff retries, cached page restores without overlapping',()=>{
  const h=harness();h.advance(1500);h.advance(8000);
  assert.equal(h.requests[0].aborted,true);assert.match(h.notice.textContent,/No se puede comprobar/);
  h.advance(3000);assert.equal(h.requests.length,2);
  h.listeners.pagehide({});assert.equal(h.requests[1].aborted,true);
  h.advance(25000);assert.equal(h.requests.length,2);
  h.listeners.pageshow({persisted:true});h.advance(0);assert.equal(h.requests.length,3);
});
test('cap is never above 40, output is text only, earlier reading position is anchored',()=>{
  const h=harness({lines:45});assert.equal(h.area.children.length,40);
  h.area.scrollTop=160;
  h.advance(1500);h.requests[0].response(200,{id,state:'done',phase:'completed',online:true,nonce:token,answer:'<script>'+('x'.repeat(13000))});
  assert.equal(h.area.children.length,40);assert.equal(h.area.scrollTop,98);
  const end=h.area.children[39].children[1];assert.equal(end.textContent.length,12000);assert.match(end.textContent,/^<script>/);
});
test('XHR setup failures do not wedge the client; receiving 403 stops polling',()=>{
  const h=harness({fail:true});h.advance(1500);assert.equal(h.requests.length,0);
  h.advance(3000);assert.equal(h.requests.length,1);
  h.requests[0].response(403,{}); h.advance(40000);
  assert.equal(h.requests.length,1);assert.equal(h.send.disabled,true);
});
