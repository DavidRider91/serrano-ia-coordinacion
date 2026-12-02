'use strict';
const a=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),p=require('node:path');
const {handle}=require('./codex-estado.cjs');
const url='/pruebas/vector-codex/estado';
let live=true,calls=0;
function request(method,url,bridge={isOnline(){calls++;return live;}}){
 let result={};
 const accepted=handle({method,url},{writeHead(status,headers){result.status=status;result.headers=headers;},end(body){result.body=String(body);}},bridge);
 return {...result,accepted};
}
a.equal(request('POST',url).status,405);a.equal(calls,0);
a.equal(request('GET','/sesion/codex').accepted,false);
a.deepEqual(JSON.parse(request('GET',url).body),{online:true});
a.match(request('GET',url).headers['Cache-Control'],/no-store/);
a.equal(request('GET',url,{isOnline(){throw Error('private');}}).body,'{"online":false}');
const els={},requests=[],get=id=>els[id]||(els[id]={value:'',setAttribute(k,v){this[k]=v;}});
function XHR(){requests.push(this);}
XHR.prototype.open=function(method,target){a.equal(method,'GET');a.equal(target,url);};
XHR.prototype.send=function(data){a.equal(data,null);};
const src=p.join(__dirname,'codex-estado.js');
const code=fs.readFileSync(src,'utf8');
a.doesNotMatch(code,/\b(?:let|const|fetch|Promise)\b|=>/);
vm.runInNewContext(code,{document:{getElementById:get},XMLHttpRequest:XHR,setTimeout(){return 1;},clearTimeout(){}});
function click(id){get(id).onclick();}
function finish(xhr){const r=request('GET',url);xhr.status=r.status;xhr.responseText=r.body;xhr.onload();}
click('codex');a.equal(requests.length,1);a.match(get('status').innerHTML,/pendiente/);
get('draft').value='conservar';
click('jarvis');live=false;finish(requests[0]);
click('codex');a.equal(requests.length,1);a.match(get('status').innerHTML,/No se pudo conectar/);
click('retry');a.equal(requests.length,2);live=true;finish(requests[1]);
a.match(get('status').innerHTML,/Conectado/);a.equal(get('send').disabled,true);a.equal(get('draft').value,'conservar');
console.log('PASS: solo lectura autenticada por puerta exterior; senal estricta, error, reintento y borrador sin envio');
