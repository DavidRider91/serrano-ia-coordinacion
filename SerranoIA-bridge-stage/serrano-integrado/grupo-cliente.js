(function () {
  'use strict';
  var form=document.getElementById('grupo-form'), input=document.getElementById('message'), list=document.getElementById('grupo-hilo'), note=document.getElementById('grupo-estado'), send=document.getElementById('grupo-enviar');
  if(!form||!input||!list||!note||!send||!window.XMLHttpRequest)return;
  var polling=false, sending=false, previous='', timer, failures=0, baseline=null, uncertain=false, archiveNotice=false;
  function request(method,url,body,cb){
    var x=new XMLHttpRequest(), ended=false;
    function finish(ok){if(ended)return;ended=true;cb(ok?x:null);}
    x.open(method,url,true);
    x.timeout=12000;
    x.setRequestHeader('Accept','application/json');
    if(body)x.setRequestHeader('Content-Type','application/x-www-form-urlencoded;charset=UTF-8');
    x.onload=function(){finish(true)};
    x.onerror=x.ontimeout=x.onabort=function(){finish(false)};
    x.send(body);
  }
  function plain(tag,css,value){
    var el=document.createElement(tag); if(css)el.className=css;
    if(value)el.appendChild(document.createTextNode(value));return el;
  }
  function render(rows){
    var stamp=JSON.stringify(rows), stick=window.pageYOffset+window.innerHeight>=document.documentElement.scrollHeight-95;
    if(stamp===previous)return;
    previous=stamp;
    var frag=document.createDocumentFragment(), i, k, row, m, turn, reply;
    for(i=0;i<rows.length;i++){
      row=rows[i];turn=plain('article','grupo-turno');
      turn.appendChild(plain('p','grupo-tu',row.message));
      for(k=0;k<row.members.length;k++){
        m=row.members[k];reply=plain('div','grupo-respuesta');
        reply.appendChild(plain('strong','grupo-nombre',m.name));
        reply.appendChild(plain('span','grupo-etiqueta',m.label));
        if(m.text)reply.appendChild(plain('p','grupo-texto',m.text));
        turn.appendChild(reply);
      }
      frag.appendChild(turn);
    }
    while(list.firstChild)list.removeChild(list.firstChild);
    if(rows.length)list.appendChild(frag);else list.appendChild(plain('p','grupo-vacio','Envía un mensaje para empezar la conversación.'));
    if(stick)window.scrollTo(0,document.documentElement.scrollHeight);
  }
  function update(){
    if(polling)return;
    if(document.hidden){timer=window.setTimeout(update,3500);return;}
    polling=true;
    request('GET','/grupo-jarvis/estado',null,function(x){
      polling=false; var data, next=4000;
      if(x&&x.status===200){
        try{data=JSON.parse(x.responseText);render(data.messages);baseline=data;send.disabled=sending&&!uncertain;
          if(!sending&&!uncertain){form.elements.token.value=data.token;form.elements.id.value=data.id;note.textContent=archiveNotice?'Ya se registró y salió del historial. No se ha reenviado.':data.pending?'Los agentes están respondiendo…':'';}
          failures=0;next=data.pending?2200:6500;
        }catch(e){failures++;}
      }else failures++;
      if(failures>=2&&!uncertain&&!sending)note.textContent='Conexión interrumpida. El borrador sigue aquí.';
      timer=window.setTimeout(update,failures?Math.min(15000,3500*failures):next);
    });
  }
  function poke(){window.clearTimeout(timer);if(!polling)update();}
  form.onsubmit=function(e){
    if(e&&e.preventDefault)e.preventDefault();
    var value=input.value, id=form.elements.id.value;
    if(sending)return false;
    if(!value.replace(/^\s+|\s+$/g,''))return false;
    if(uncertain&&uncertain!==value){note.textContent='El envío anterior no se confirmó. Restaura ese texto para consultar el mismo envío, sin duplicarlo.';return false;}
    sending=true;archiveNotice=false;send.disabled=true;note.textContent='Enviando…';
    var body='token='+encodeURIComponent(form.elements.token.value)+'&id='+encodeURIComponent(id)+'&text='+encodeURIComponent(value);
    request('POST','/grupo-jarvis',body,function(x){
      sending=false;send.disabled=false;var data;
      if(x&&x.status===202){
        try{data=JSON.parse(x.responseText);}catch(e){}
        if(data&&data.id===id){uncertain=false;archiveNotice=!!data.archived;if(input.value===value)input.value='';form.elements.id.value=data.nextId;note.textContent=data.archived?'Ya se registró y salió del historial. No se ha reenviado.':'Enviado. Esperando respuestas…';poke();return;}
      }
      if(x&&x.status>=400&&x.status<500){
        try{data=JSON.parse(x.responseText);}catch(e){}
        if(data&&data.code==='invalid_or_expired_id'){
          uncertain=value;note.textContent='El formulario caducó. No se ha reenviado; copia el borrador antes de recargar.';
        }else{uncertain=false;note.textContent='No se admitió el mensaje. El borrador sigue aquí.';}
      }else{uncertain=value;note.textContent='No se confirmó. Si pulsas Enviar otra vez con el mismo texto, se consulta el mismo envío.';}
      poke();
    });
    return false;
  };
  update();
})();
