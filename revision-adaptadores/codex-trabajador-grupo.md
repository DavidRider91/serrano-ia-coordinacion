# Candidato · permiso del trabajador de Codex

Parche ensayado en copia local con Node 24.22.1, sesión y API simuladas: 8/8. No se arrancó el trabajador conectado ni se envió nada. El permiso desaparece al reiniciar, solo autoriza el texto exacto en la conversación ligada y no se reutiliza. No aplicar este parche a producción por separado.

Antes de registrar Codex en la Sala: conectar una cola separada del botón individual que no sea consumible por el trabajador legado; ligar su alta al permiso y a la identidad del solicitante; integrar el cierre `revoke-group-before-dispatch` de forma autenticada e idempotente para un trabajo de grupo, con prueba de reinicio/corte y sin reenvíos; y comprobar el flujo de los cuatro recibos. La nueva operación estaba simulada en esta prueba, no existe aún en el puente habitual.

## Parche de la copia
```diff
diff --git a/codex-nipogi-direct-runner.cjs b/codex-nipogi-direct-runner.cjs
index e38211f..ca68773 100644
--- a/codex-nipogi-direct-runner.cjs
+++ b/codex-nipogi-direct-runner.cjs
@@ -5 +5 @@ const tids=x=>typeof x==='string'&&/^[A-Za-z0-9_-]{1,128}$/.test(x);
-function makeDirectRunner({threadId,request,openSession,journal,pause=sleep,trace=()=>{},supportsProgress=()=>false}){
+function makeDirectRunner({threadId,request,openSession,journal,pause=sleep,trace=()=>{},supportsProgress=()=>false,groupOnly=false,groupGate=null}){
@@ -6,0 +7 @@ function makeDirectRunner({threadId,request,openSession,journal,pause=sleep,trac
+ if(groupOnly&&(typeof groupGate?.consume!=='function'||typeof groupGate?.discard!=='function'))throw Error('Permiso del grupo requerido');
@@ -44,0 +46,4 @@ function makeDirectRunner({threadId,request,openSession,journal,pause=sleep,trac
+     if(groupOnly&&!groupGate.consume({jobId:id,payload:job.prompt,workerThreadId:threadId})){
+      await api('revoke-group-before-dispatch',keys);
+      return {state:'cancelled',id};
+     }
@@ -69,0 +75 @@ function makeDirectRunner({threadId,request,openSession,journal,pause=sleep,trac
+    if(groupOnly)groupGate.discard(id);
```

## Pruebas del permiso
```js
'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {makeCodexGroupGate}=require('./codex-permiso-sala.cjs');

const threadId='conversacion-de-prueba';
const jobId='1'.repeat(32);
const rawText='Dato ñ';
const payload=JSON.stringify({message:rawText});
function fixture() {
 const gate=makeCodexGroupGate({threadId});
 const controller=new AbortController();
 let count=0, allowed=true;
 const delivery={id:'a'.repeat(48),destination:'codex',signal:controller.signal,claim(s){
  assert.equal(s,rawText);count++;return allowed;
 }};
 assert.equal(gate.register({jobId,rawText,delivery}),true);
 return {gate,controller,delivery,calls:()=>count,revoke:()=>{allowed=false;}};
}
const request=Object.freeze({jobId,payload,workerThreadId:threadId});
test('el trabajador consume una única aprobación vinculada al texto',()=>{
 const f=fixture();
 assert.equal(f.gate.consume({...request,workerThreadId:'otro'}),false);
 assert.equal(f.gate.consume(request),true);
 assert.equal(f.gate.consume(request),false);
 assert.equal(f.calls(),1);
});
test('un corte anterior al envío o un reinicio no recuperan permisos',()=>{
 const f=fixture();
 f.controller.abort();
 assert.equal(f.gate.consume(request),false);
 assert.equal(makeCodexGroupGate({threadId}).consume(request),false);
 assert.equal(f.calls(),0);
});
test('un cambio de texto, destino o adjunto no envía ni permite reutilizar el intento',()=>{
 const f=fixture();
 assert.equal(f.gate.register({jobId:'2'.repeat(32),rawText,delivery:{...f.delivery,destination:'jarvis'}}),false);
 assert.equal(f.gate.consume({...request,payload:JSON.stringify({message:rawText,attachment:'dato'})}),false);
 assert.equal(f.gate.consume(request),false);
 assert.equal(f.calls(),0);
});
test('la retirada del permiso mientras el trabajador prepara el turno impide la entrega',()=>{
 const f=fixture();f.revoke();
 assert.equal(f.gate.consume(request),false);
 assert.equal(f.gate.consume(request),false);
 assert.equal(f.calls(),1);
});
```

## Pruebas del trabajador
```js
'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {makeCodexGroupGate}=require('./codex-permiso-sala.cjs');
const {makeDirectRunner}=require('./codex-nipogi-direct-runner.cjs');
const id='7'.repeat(32), lease='4'.repeat(32), threadId='destino-fixture', text='Mensaje ficticio';
const prompt=JSON.stringify({message:text});
async function run({mode}={}){
 const groupGate=makeCodexGroupGate({threadId});
 const ops=[];
 let allowed=true, calls=0;
 if(mode!=='restart')groupGate.register({jobId:id,rawText:text,delivery:{
  id:'d'.repeat(48),destination:'codex',signal:new AbortController().signal,claim:msg=>allowed&&msg===text}});
 const request=async (op)=>{
  ops.push(op);
  if(op==='claim')return {job:{id,lease,threadId,prompt,recover:false}};
  if(op==='progress')return {state:'claimed'};
  return {};
 };
 const journal={load:()=>null,intent(){if(mode==='cut')allowed=false;},ack:(id,threadId,turnId)=>({turnId})};
 const runner=makeDirectRunner({threadId,request,journal,supportsProgress:()=>true,groupOnly:true,groupGate,openSession:()=>({
  prepare:async()=>{},begin:async()=>{calls++;return {threadId,turnId:'turno-fixture'};},
  result:async()=>({threadId,turnId:'turno-fixture',status:'completed',text:'OK'})
 })});
 return {result:await runner(),calls,ops};
}
test('el modo de grupo exige un control compartido',()=>{
 assert.throws(()=>makeDirectRunner({threadId,request(){},openSession(){},groupOnly:true}),/Permiso del grupo/);
});
test('tras retirar el permiso durante la preparaci�n, el trabajador no inicia el turno',async()=>{
 const actual=await run({mode:'cut'});
 assert.equal(actual.calls,0); assert.equal(actual.result.state,'cancelled');
 assert.ok(actual.ops.includes('revoke-group-before-dispatch'));
});
test('al reiniciar, los trabajos viejos no inician un turno nuevo',async()=>{
 const actual=await run({mode:'restart'});
 assert.equal(actual.calls,0); assert.equal(actual.result.state,'cancelled');
});
test('el trabajador conserva el acuse de un turno efectivamente autorizado',async()=>{
 const actual=await run();
 assert.equal(actual.calls,1); assert.equal(actual.result.state,'done');
 assert.ok(actual.ops.includes('receipt'));
});
```
