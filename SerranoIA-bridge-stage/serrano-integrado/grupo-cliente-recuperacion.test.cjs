'use strict';
const t=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const source=fs.readFileSync(process.env.TEST_CLIENT||__dirname+'/grupo-cliente.js','utf8');
function page(options={}){
 const xhrs=[],timers=new Map(),storage=options.storage||new Map();
 let seq=0;
 const controls={};
 const token={value:'token-inicial'},id={value:'id-inicial'};
 const node=()=>({style:{},handlers:{},addEventListener(k,f){this.handlers[k]=f},appendChild(){}});
 const start=options.value===undefined?'borrador':options.value;
 const input=Object.assign(node(),{value:start,defaultValue:start,getAttribute:name=>name==='data-pilot-draft'&&options.pilot?'1':null});
 const form={elements:{token,id}},note={textContent:''},send={disabled:false,textContent:'Enviar',parentNode:{insertBefore(el){controls[el.textContent]=el}}};
 const list={firstChild:null,appendChild(){},removeChild(){}};
 const ids={'grupo-form':form,message:input,'grupo-hilo':list,'grupo-estado':note,'grupo-enviar':send};
 class X{open(method,url){this.method=method;this.url=url} setRequestHeader(){} send(body){this.body=body;this.atSend=[...storage.values()];xhrs.push(this)}}
 const window=Object.assign(node(),{XMLHttpRequest:X,pageYOffset:0,innerHeight:100,scrollTo(){},confirm(){throw Error('window.confirm no está disponible')},
  sessionStorage:{getItem:k=>storage.get(k),setItem(k,v){if(options.private){const e=Error('quota');e.name='QuotaExceededError';throw e;}storage.set(k,v)},removeItem:k=>storage.delete(k)},
  setTimeout(fn){timers.set(++seq,fn);return seq},clearTimeout(i){timers.delete(i)}});
 const document={hidden:false,getElementById:x=>ids[x],createElement:node,createDocumentFragment:node,createTextNode:node,documentElement:{scrollHeight:100}};
 vm.runInNewContext(source,{window,document,XMLHttpRequest:X});
 const approval=controls['Autorizar este borrador'];
 const restorePending=controls['Restaurar texto pendiente'];
 function next(i,status,body){const x=xhrs[i];assert.ok(x);x.status=status;x.responseText=JSON.stringify(body);x.onload();}
 function get(i,tk,name){next(i,200,{token:tk,id:name,messages:[],pending:false})}
 function tick(){const old=timers.entries().next().value;assert.ok(old);timers.delete(old[0]);old[1]()}
 function post(){let prev=xhrs.length;form.onsubmit({preventDefault(){}});return xhrs.slice(prev).filter(x=>x.method==='POST')[0]}
 function edit(value){input.value=value;input.handlers.input();}
 return {xhrs,token,id,input,note,send,approval,restorePending,storage,next,get,tick,post,edit,expire:(i,code=409)=>next(i,code,{code:'invalid_or_expired_id'}),posts:()=>xhrs.filter(x=>x.method==='POST').length,pageshow:()=>window.handlers.pageshow({persisted:true}),authorize:()=>approval.handlers.click()};
}
function unknownThenExpired(){
 const p=page();p.get(0,'tk','old');p.post();p.xhrs[1].ontimeout();p.get(2,'tk','poll');
 assert.match(p.post().body,/id=old/);p.expire(3);p.get(4,'new-token','new-id');
 return p;
}
t('1 primer rechazo de caducidad: formulario renovado, borrador intacto y sin segundo POST',()=>{
 for(const status of [403,409]){
  const p=page();p.get(0,'tk','old');p.post();p.edit('borrador editado');p.expire(1,status);
  assert.equal(p.send.disabled,true);p.get(2,'tk2','fresh');
  assert.equal(p.input.value,'borrador editado');assert.match(p.note.textContent,/No enviado/);
  assert.equal(p.posts(),1);assert.equal(p.approval.style.display,'none');
  assert.match(p.post().body,/token=tk2&id=fresh&text=borrador%20editado/);
 }
});
t('2 posterior a un intento incierto: requiere acción separada y mantiene sin confirmar',()=>{
 const p=unknownThenExpired();assert.match(p.note.textContent,/sin confirmar/i);assert.equal(p.input.value,'borrador');
 assert.equal(p.send.disabled,true);assert.equal(p.post(),undefined);assert.equal(p.posts(),2);
 p.authorize();assert.equal(p.send.disabled,false);assert.equal(p.posts(),2);
 assert.match(p.post().body,/token=new-token&id=new-id/);
});
t('3 edición, incluso volver al texto anterior, invalida la autorización',()=>{
 const p=unknownThenExpired();p.authorize();p.edit('otro');p.edit('borrador');assert.equal(p.post(),undefined);
 assert.equal(p.send.disabled,true);p.authorize();assert.match(p.post().body,/text=borrador/);
});
t('4 doble pulsación en envío caducado no autoriza ni repite',()=>{
 const p=page();p.get(0,'tk','old');p.post();p.post();p.expire(1);
 p.post();p.get(2,'tk','nuevo');assert.equal(p.posts(),1);assert.equal(p.approval.style.display,'none');
});
t('5 reintento con mismo texto reaprovecha el mismo ID y no pide autorización',()=>{
 const p=page();p.get(0,'tk','old');const first=p.post().body;p.xhrs[1].onerror();p.get(2,'tk','unused');
 assert.equal(p.post().body,first);p.next(3,202,{id:'old',nextId:'next'});
 assert.equal(p.approval.style.display,'none');assert.equal(p.input.value,'');
});
t('6 guarda el intento antes del POST y lo recupera tras recargar sin reenvío',()=>{
 const p=page();p.get(0,'tk','old');p.edit('persistido');const first=p.post();
 assert.equal(JSON.parse(first.atSend[0]).attempt.id,'old');
 const re=page({storage:p.storage,value:''});re.get(0,'tk2','new');
 assert.equal(re.input.value,'persistido');assert.equal(re.posts(),0);assert.match(re.post().body,/token=tk&id=old/);
 re.expire(1,403);re.get(2,'tk2','new');assert.equal(re.post(),undefined);
});
t('7 almacenamiento privado: conserva la edición en memoria y avisa',()=>{
 const p=page({private:true});p.get(0,'tk','old');p.edit('sin almacenamiento');
 assert.equal(p.input.value,'sin almacenamiento');assert.match(p.note.textContent,/recargas.*perderse/i);assert.equal(p.posts(),0);
});
t('8 pageshow persistido: extrae estado fresco aunque hubiera GET en marcha, sin enviar',()=>{
 const p=page();p.edit('atrás');p.pageshow();assert.equal(p.send.disabled,true);p.get(0,'viejo','viejo');
 assert.equal(p.send.disabled,true);p.get(1,'nuevo','fresh');assert.equal(p.send.disabled,false);
 assert.equal(p.posts(),0);assert.equal(p.input.value,'atrás');assert.match(p.post().body,/token=nuevo&id=fresh/);
});
t('9 202 archivado limpia el borrador y no lanza un segundo envío',()=>{
 const p=page();p.get(0,'tk','old');p.post();p.next(1,202,{id:'old',nextId:'nuevo',archived:true});
 assert.equal(p.input.value,'');assert.equal(p.storage.size,0);assert.match(p.note.textContent,/No se ha reenviado/);assert.equal(p.posts(),1);
});
t('10 202 de otro ID mantiene la entrega sin confirmar y conserva el borrador',()=>{
 const p=page();p.get(0,'tk','old');p.post();p.next(1,202,{id:'otro',nextId:'nuevo'});
 assert.match(p.note.textContent,/sin confirmar/i);assert.equal(p.input.value,'borrador');
 assert.equal(JSON.parse([...p.storage.values()][0]).attempt.id,'old');
});
t('11 valida 4000 bytes UTF-8 sin truncar ni contactar: acentos, emojis y límite exacto',()=>{
 const p=page();p.get(0,'tk','old');
 p.edit('á'.repeat(2001));assert.equal(p.post(),undefined);assert.match(p.note.textContent,/4000 bytes/);
 p.edit('😀'.repeat(1001));assert.equal(p.post(),undefined);assert.equal(p.posts(),0);
 p.edit('á'.repeat(2000));assert.equal(p.post().method,'POST');
});
t('12 sondeo concurrente preserva el ID, el token y el borrador de un intento incierto',()=>{
 const p=page();p.get(0,'tk','old');p.post();p.xhrs[1].ontimeout();p.get(2,'otro','nuevo');p.tick();p.get(3,'otra','nuevo2');
 assert.equal(p.id.value,'old');assert.equal(p.token.value,'tk');assert.equal(p.input.value,'borrador');assert.equal(p.posts(),1);
});
t('15 después de aprobar un nuevo envío, un 202 coincidente limpia el almacenamiento',()=>{
 const p=unknownThenExpired();p.authorize();p.post();p.next(5,202,{id:'new-id',nextId:'next'});
 assert.equal(p.input.value,'');assert.equal(p.storage.size,0);assert.match(p.note.textContent,/Enviado/);
});
t('un segundo rechazo de caducidad preserva la advertencia y requiere nueva autorización',()=>{
 const p=unknownThenExpired();p.authorize();p.post();p.expire(5);p.get(6,'new-token2','new-id2');
 assert.match(p.note.textContent,/sin confirmar/i);assert.equal(p.post(),undefined);assert.equal(p.posts(),3);
});
t('la autorización exacta nunca sobrevive a una recarga',()=>{
 const p=unknownThenExpired();p.authorize();assert.equal(p.send.disabled,false);
 const re=page({storage:p.storage,value:''});re.get(0,'tk-new','id-new');
 assert.equal(re.input.value,'borrador');assert.equal(re.send.disabled,true);assert.equal(re.post(),undefined);
 assert.equal(re.approval.style.display,'inline-block');
});
t('renovar el formulario no oculta ni perpetúa el estado de otros agentes',()=>{
 const p=page();p.get(0,'tk','old');p.post();p.expire(1);
 p.next(2,200,{token:'tk',id:'fresh',messages:[],pending:true});
 assert.match(p.note.textContent,/No enviado/);
 assert.match(p.note.textContent,/Los agentes están respondiendo/);
 p.tick();p.get(3,'tk','fresh2');
 assert.doesNotMatch(p.note.textContent,/Los agentes están respondiendo/);
});

t('restaurar tras editar y recargar: sin POST, sin autorización y con el ID original',()=>{
 const p=page();p.get(0,'tk','old');const first=p.post().body;
 assert.equal(p.restorePending.disabled,true);
 p.edit('editado');p.restorePending.handlers.click();assert.equal(p.input.value,'editado');
 p.xhrs[1].ontimeout();p.get(2,'tk','nuevo');
 const re=page({storage:p.storage,value:''});re.get(0,'nuevo-token','nuevo-id');
 assert.equal(re.input.value,'editado');assert.equal(re.restorePending.style.display,'inline-block');
 re.restorePending.handlers.click();
 assert.equal(re.input.value,'borrador');assert.equal(re.posts(),0);
 assert.equal(re.approval.style.display,'none');assert.equal(re.restorePending.style.display,'none');
 assert.equal(JSON.parse([...re.storage.values()][0]).draft,'borrador');
 assert.equal(re.post().body,first);
});
t('restaurar no autoriza un borrador tras caducar el intento incierto',()=>{
 const p=unknownThenExpired();p.edit('otro');
 assert.equal(p.restorePending.style.display,'none');
 p.restorePending.handlers.click();
 assert.equal(p.input.value,'otro');assert.equal(p.post(),undefined);
 assert.equal(p.posts(),2);assert.equal(p.send.disabled,true);
});

t('el piloto ignora un borrador anterior y preserva el borrador habitual',()=>{
 const exact='Responde solo OK';
 const regular={draft:'borrador habitual',attempt:null,requiresApproval:false};
 const stale={draft:'OK',attempt:null,requiresApproval:false};
 const storage=new Map([['serrano-grupo-borrador-v1',JSON.stringify(regular)],['serrano-grupo-borrador-piloto-v1',JSON.stringify(stale)]]);
 const p=page({storage,value:exact,pilot:true});
 assert.equal(p.input.value,exact);assert.equal(p.posts(),0);
 assert.equal(page({storage}).input.value,regular.draft);
});
t('una recarga del piloto conserva el ID de entrega incierta sin reenviar',()=>{
 const exact='Responde solo OK';
 const p=page({value:exact,pilot:true});p.get(0,'tk','old');
 const original=p.post().body;
 const re=page({storage:p.storage,value:exact,pilot:true});re.get(0,'tk2','fresh');
 assert.equal(re.posts(),0);assert.match(re.note.textContent,/sin confirmar/i);
 assert.equal(re.post().body,original);
});
