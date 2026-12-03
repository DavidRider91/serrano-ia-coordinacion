(function () {
  'use strict';
  var form=document.getElementById('grupo-form'), input=document.getElementById('message'), list=document.getElementById('grupo-hilo'), note=document.getElementById('grupo-estado'), send=document.getElementById('grupo-enviar');
  if(!form||!input||!list||!note||!send||!window.XMLHttpRequest)return;
  var polling=false, sending=false, previous='', timer, failures=0;
  function request(method,url,body,cb){
    var x=new XMLHttpRequest(), ended=false;
    function finish(ok){if(ended)return;ended=true;cb(ok?x:null);}
    x.open(method,url,true);
    x.timeout=12000;
    x.setRequestHeader('Accept','application/json');
    if(body)x.setRequestHeader('Content-Type','application/x-www-form-urlencoded;charset=UTF-8');
    x.onload=function(){finish(true)};
    x.onerror=x.ontimeout=x.onabort=function(){finish(false)};
    try{x.send(body);}catch(e){finish(false);}
  }
  function plain(tag,css,value){
    var el=document.createElement(tag); if(css)el.className=css;
    if(value)el.appendChild(document.createTextNode(value));return el;
  }
  function reviewForm(row,reviewToken){
    var f=plain('form',''), i, h, fields=[['token',reviewToken],['roundId',row.id]], b;
    f.method='post';f.action='/grupo-jarvis';
    for(i=0;i<fields.length;i++){
      h=plain('input','');h.type='hidden';h.name=fields[i][0];h.value=fields[i][1];f.appendChild(h);
    }
    b=plain('button','','Revisar destinos externos de este mensaje');
    b.type='submit';b.name='action';b.value='preview_round';b.style.minHeight='44px';
    f.appendChild(b);return f;
  }
  function render(rows,reviewToken){
    var stamp=JSON.stringify([rows,reviewToken]), stick=window.pageYOffset+window.innerHeight>=document.documentElement.scrollHeight-95;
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
      if(row.canReview===true&&/^[a-f0-9]{64}$/.test(reviewToken||''))turn.appendChild(reviewForm(row,reviewToken));
      frag.appendChild(turn);
    }
    while(list.firstChild)list.removeChild(list.firstChild);
    if(rows.length)list.appendChild(frag);else list.appendChild(plain('p','grupo-vacio','Envía un mensaje para empezar la conversación.'));
    if(stick)window.scrollTo(0,document.documentElement.scrollHeight);
  }
  // Session storage is scoped to this tab. The approval is deliberately never stored.
  var pilotDraft=input.getAttribute('data-pilot-draft')==='1';
  var storeKey=pilotDraft?'serrano-grupo-borrador-piloto-v1':'serrano-grupo-borrador-v1', storageFailed=false, attempt=null, requiresApproval=false;
  var approvedText=null, refreshForm=false, refreshEpoch=0, livePending=false, notice='', label=send.textContent||'Enviar';
  var approval=document.createElement('button');
  approval.type='button';
  approval.textContent='Autorizar este borrador';
  approval.style.minHeight='44px';
  approval.style.margin='8px 0';
  send.parentNode.insertBefore(approval,send.nextSibling);
  var restorePending=document.createElement('button');
  restorePending.type='button';
  restorePending.textContent='Restaurar texto pendiente';
  restorePending.style.minHeight='44px';
  restorePending.style.margin='8px 0';
  send.parentNode.insertBefore(restorePending,approval);
  function byteCount(value){
    var n=0,i,c,lo;
    for(i=0;i<value.length;i++){
      c=value.charCodeAt(i);
      if(c>=55296&&c<=56319){
        lo=value.charCodeAt(++i);if(!(lo>=56320&&lo<=57343))return -1;n+=4;
      }else if(c>=56320&&c<=57343)return -1;
      else n+=c<128?1:c<2048?2:3;
    }
    return n;
  }
  function validForm(data){return data&&typeof data.token==='string'&&data.token&&typeof data.id==='string'&&data.id;}
  function save(){
    try{
      var storage=window.sessionStorage;
      if(!input.value&&!attempt&&!requiresApproval)storage.removeItem(storeKey);
      else storage.setItem(storeKey,JSON.stringify({draft:input.value,attempt:attempt,requiresApproval:requiresApproval}));
      storageFailed=false;
    }catch(e){storageFailed=true;}
  }
  function restore(){
    try{
      var data=JSON.parse(window.sessionStorage.getItem(storeKey)||'null');
      if(!data)return;
      if(typeof data.draft==='string'&&(!pilotDraft||data.draft===input.defaultValue))input.value=data.draft;
      if(validForm(data.attempt)&&typeof data.attempt.text==='string'){
        attempt=data.attempt;form.elements.token.value=attempt.token;form.elements.id.value=attempt.id;
        notice='Entrega sin confirmar. Puedes consultar el mismo envío.';
      }
      requiresApproval=data.requiresApproval===true;
      if(requiresApproval&&!attempt)notice='La entrega anterior sigue sin confirmar. Autoriza el borrador si quieres enviarlo como nuevo.';
    }catch(e){storageFailed=true;}
  }
  function paint(){
    var warning=storageFailed?' El borrador solo está en esta página: si recargas, puede perderse.':'';
    restorePending.style.display=attempt&&attempt.text!==input.value?'inline-block':'none';
    restorePending.disabled=sending||refreshForm;
    approval.style.display=requiresApproval&&!attempt?'inline-block':'none';
    approval.disabled=sending||refreshForm||approvedText===input.value||!input.value.replace(/^\s+|\s+$/g,'');
    send.textContent=requiresApproval&&!attempt?'Enviar como nuevo':label;
    send.disabled=sending||refreshForm||(requiresApproval&&!attempt&&approvedText!==input.value);
    var waiting=livePending&&!sending&&!refreshForm&&!attempt&&!requiresApproval?'Los agentes están respondiendo…':'';
    var main=notice==='Enviado. Esperando respuestas…'&&waiting?waiting:notice;
    note.textContent=main+(waiting&&waiting!==main?(main?' ':'')+waiting:'')+warning;
  }
  input.addEventListener('input',function(){
    if(approvedText!==null&&approvedText!==input.value){approvedText=null;notice='El borrador cambió. Autorízalo de nuevo si quieres enviarlo.';}
    save();paint();
  });
  restorePending.addEventListener('click',function(){
    if(!attempt||sending||refreshForm||attempt.text===input.value)return;
    input.value=attempt.text;
    approvedText=null;
    notice='Texto pendiente restaurado. No se ha enviado nada.';
    save();paint();
  });
  approval.addEventListener('click',function(){
    if(!requiresApproval||attempt||sending||refreshForm||!input.value.replace(/^\s+|\s+$/g,''))return;
    approvedText=input.value;
    notice='Borrador autorizado. Pulsa «Enviar como nuevo» si quieres enviarlo. Podría duplicar la entrega sin confirmar.';
    paint();
  });
  function resetForm(){
    refreshForm=true;refreshEpoch++;approvedText=null;
  }
  function update(){
    if(polling)return;
    if(document.hidden){timer=window.setTimeout(update,3500);return;}
    var atEpoch=refreshEpoch;
    polling=true;
    request('GET','/grupo-jarvis/estado',null,function(x){
      polling=false; var data, next=4000;
      if(x&&x.status===200){
        try{
          data=JSON.parse(x.responseText);render(data.messages,data.token);livePending=data.pending===true;
          if(!sending&&atEpoch===refreshEpoch&&validForm(data)){
            if(!attempt){form.elements.token.value=data.token;form.elements.id.value=data.id;}
            if(refreshForm){
              refreshForm=false;
              if(!notice)notice='Formulario actualizado. Tu borrador sigue aquí.';
            }
          }
          failures=0;next=data.pending?2200:6500;
        }catch(e){failures++;}
      }else failures++;
      if(failures>=2&&!attempt&&!sending&&!requiresApproval)notice='Conexión interrumpida. El borrador sigue aquí.';
      paint();
      if(refreshForm&&atEpoch!==refreshEpoch){update();return;}
      timer=window.setTimeout(update,failures?Math.min(15000,3500*failures):next);
    });
  }
  function poke(){window.clearTimeout(timer);if(!polling)update();}
  window.addEventListener('pageshow',function(event){
    if(!event.persisted)return;
    resetForm();
    if(!attempt&&!sending)notice='Actualizando el formulario. Tu borrador sigue aquí.';
    paint();poke();
  });
  form.onsubmit=function(e){
    if(e&&e.preventDefault)e.preventDefault();
    var value=input.value, prior=attempt, hadExpired=requiresApproval, n, id, token, body;
    if(sending||refreshForm||!value.replace(/^\s+|\s+$/g,''))return false;
    if(prior&&prior.text!==value){notice='Entrega sin confirmar. Restaura exactamente el texto anterior para consultar ese mismo envío.';paint();return false;}
    if(hadExpired&&!prior&&approvedText!==value){
      notice='Entrega anterior sin confirmar. Autoriza el texto exacto antes de enviarlo como nuevo.';paint();return false;
    }
    n=byteCount(value);
    if(n<0||n>4000){notice=(prior?'Entrega anterior sin confirmar. ':'No enviado: ')+(n<0?'El texto contiene un carácter no válido.':'El texto supera el límite de 4000 bytes.');paint();return false;}
    id=prior?prior.id:form.elements.id.value;
    token=prior?prior.token:form.elements.token.value;
    body='token='+encodeURIComponent(token)+'&id='+encodeURIComponent(id)+'&text='+encodeURIComponent(value);
    approvedText=null;sending=true;
    attempt={id:id,token:token,text:value};
    notice=prior?'Consultando el mismo envío…':'Enviando…';
    save();paint(); // Before xhr.send(): a reload must not turn uncertainty into a first send.
    request('POST','/grupo-jarvis',body,function(x){
      sending=false;
      var data;
      if(x&&(x.status===202||x.status===403||x.status===409)){
        try{data=JSON.parse(x.responseText);}catch(e){}
      }
      if(x&&x.status===202&&data&&data.id===id){
        attempt=null;requiresApproval=false;if(input.value===value)input.value='';
        if(typeof data.nextId==='string'&&data.nextId)form.elements.id.value=data.nextId;else resetForm();
        notice=data.archived?'Ya se registró y salió del historial. No se ha reenviado.':'Enviado. Esperando respuestas…';
      }else if(x&&x.status>=400&&x.status<500){
        if(data&&data.code==='invalid_or_expired_id'){
          attempt=null;requiresApproval=!!prior||hadExpired;resetForm();
          notice=requiresApproval?'Entrega anterior sin confirmar. Renovando el formulario; un nuevo envío podría duplicarla.':'No enviado. Renovando el formulario; el borrador sigue aquí.';
        }else if(prior){
          attempt=prior;notice='La entrega anterior sigue sin confirmar. No se ha iniciado un envío nuevo.';
        }else{
          attempt=null;requiresApproval=hadExpired;
          notice=hadExpired?'El intento nuevo fue rechazado. La entrega anterior sigue sin confirmar.':'No enviado. El borrador sigue aquí.';
        }
      }else{
        notice='Entrega sin confirmar. Si pulsas Enviar con el mismo texto, se consulta el mismo envío.';
      }
      save();paint();poke();
    });
    return false;
  };
  restore();paint();update();
})();
