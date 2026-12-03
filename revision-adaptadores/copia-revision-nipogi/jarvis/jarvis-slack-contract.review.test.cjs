'use strict';
// Regression fixtures only: no red, credenciales ni transportes reales.
const test=require('node:test');
const assert=require('node:assert/strict');
const {fixed,findReply}=require('./jarvis-slack-contract.cjs');
const parent='1764700000.000001', replyTs='1764700000.000002', key='a'.repeat(32), prefix='SERRANOIA/1 '+key+' OK';
const entry=(suffix, changes={})=>({thread_ts:parent,user:fixed.jarvis,ts:replyTs,text:prefix+suffix,...changes});
const find=(...messages)=>findReply({ok:true,messages},parent,key);
for (const [label,separator] of [['espacio',' '],['salto de linea','\n']]) test('acepta '+label,()=>assert.deepEqual(find(entry(separator+'respuesta')),{text:'respuesta',ts:replyTs}));
test('descarta otro hilo',()=>assert.equal(find(entry(' respuesta',{thread_ts:'1764700000.000009'})),null));
test('descarta otro autor',()=>assert.equal(find(entry(' respuesta',{user:'fixture-no-es-jarvis'})),null));
test('descarta otra ronda',()=>assert.equal(find(entry(' respuesta',{text:'SERRANOIA/1 '+'b'.repeat(32)+' OK respuesta'})),null));
test('descarta dos respuestas coincidentes',()=>assert.equal(find(entry(' respuesta'),entry('\nsegunda',{ts:'1764700000.000003'})),null));
test('descarta un prefijo sin separador',()=>assert.equal(find(entry('AY respuesta')),null));
test('descarta respuesta vacia o demasiado larga',()=>{assert.equal(find(entry(' \n')),null);assert.equal(find(entry(' '+ 'á'.repeat(3001))),null);});
