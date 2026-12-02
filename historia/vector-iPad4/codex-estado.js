(function(){
'use strict';
var get=function(id){return document.getElementById(id);};
var names={jarvis:'Jarvis',chatgpt:'ChatGPT',codex:'Codex'};
var labels={jarvis:'Panel de voz',chatgpt:'Panel de chat',pending:'Conexión pendiente',ready:'Conectado',error:'No se pudo conectar'};
var icons={jarvis:'<path d="M9 10V6a3 3 0 0 1 6 0v4a3 3 0 0 1-6 0zm-3-1v1a6 6 0 0 0 12 0V9m-6 7v5m-3 0h6"/>',chatgpt:'<path d="M3 4h18v13H9l-5 4v-4H3zM7 9h10m-10 4h7"/>',pending:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',ready:'<path d="m4 12 5 5L20 6"/>',error:'<path d="M12 3 2 21h20L12 3zm0 6v5m0 3v1"/>'};
var keys=['jarvis','chatgpt','codex'],panel=get('panel'),draft=get('draft');
var active='jarvis',attempt=0,state='idle',animate=true,frame=0,feedback='';
function render(){
  var isCodex=active==='codex',key=isCodex?state:active,i;
  for(i=0;i<keys.length;i++){get(keys[i]).setAttribute('aria-pressed',String(keys[i]===active));}
  get('heading').textContent=names[active];
  get('status').innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true">'+icons[key]+'</svg> '+labels[key];
  get('detail').textContent=isCodex?'Comprobación '+attempt+'. Cambiar de panel no reinicia la comprobación.':'Vista de muestra. No transmite datos.';
  get('compose').hidden=!isCodex;
  get('retry').hidden=!(isCodex&&state==='error');
  get('send').disabled=true;
  get('feedback').textContent=isCodex?feedback:'';
}
function check(){
  var id=++attempt, x=new XMLHttpRequest(), settled=false;
  state='pending';feedback='';
  function finish(ok){if(settled||id!==attempt){return;}settled=true;state=ok?'ready':'error';if(active==='codex'){render();}}
  try{x.open('GET','/pruebas/vector-codex/estado',true);x.timeout=6000;x.onload=function(){var data;try{data=JSON.parse(x.responseText);}catch(e){finish(false);return;}finish(x.status===200&&data&&data.online===true);};x.onerror=x.ontimeout=x.onabort=function(){finish(false);};x.send(null);}catch(e){finish(false);}
}
function pick(agent){
  if(active===agent){return;}
  active=agent;
  if(agent==='codex'&&state==='idle'){check();}
  if(frame){clearTimeout(frame);frame=0;}
  panel.className=animate?'dim':'';
  render();
  if(animate){void panel.offsetWidth;frame=setTimeout(function(){panel.className='fade';frame=0;},0);}
}
for(var i=0;i<keys.length;i++){(function(agent){get(agent).onclick=function(){pick(agent);};}(keys[i]));}
get('motion').onclick=function(){animate=!animate;this.setAttribute('aria-pressed',String(animate));this.textContent=animate?'Fundido: 120 ms':'Sin fundido';if(frame){clearTimeout(frame);frame=0;}panel.className='';};
get('retry').onclick=function(){if(active==='codex'&&state==='error'){check();render();}};
draft.oninput=render;
render();
}());
