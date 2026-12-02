(function () {
  'use strict';
  var form=document.getElementById('jarvis-form'), state=document.getElementById('jarvis-state');
  var input=document.getElementById('jarvis-text'), button=document.getElementById('jarvis-send');
  var nonce=document.getElementById('jarvis-nonce'), output=document.getElementById('jarvis-result');
  var ready=form.getAttribute('data-ready')==='1', busy=false, started=0, wait=1500;
  if (!ready) return;
  button.disabled=false;
  function request(method,url,body,cb) {
    var xhr=new XMLHttpRequest(), ended=false;
    function finish(code) {
      var data=null;
      if (ended) return; ended=true;
      try { data=JSON.parse(xhr.responseText); } catch (ignore) {}
      cb(code,data);
    }
    try {
      xhr.open(method,url,true);
      xhr.timeout=12000;
      xhr.onload=function () { finish(xhr.status); };
      xhr.onerror=xhr.ontimeout=xhr.onabort=function () { finish(0); };
      if (method==='POST') xhr.setRequestHeader('Content-Type','application/x-www-form-urlencoded; charset=UTF-8');
      xhr.send(body);
    } catch (ignore) { finish(0); }
  }
  function stop(text,allow) { state.textContent=text; busy=!allow; button.disabled=!allow; }
  function poll(id) {
    if (Date.now()-started>180000) { stop('Sin respuesta confirmada. No se reenviará el mensaje.',false); return; }
    request('GET','/sesion/jarvis/estado/'+id,null,function (code,data) {
      if (code===401 || code===403 || code===404) { stop('No se puede consultar el mensaje. No se reenviará.',false); return; }
      if (code===200 && data && data.state==='done' && typeof data.answer==='string') {
        output.textContent=data.answer;
        if (/^[a-f0-9]{48}$/.test(data.nonce||'')) { nonce.value=data.nonce; stop('Respuesta recibida.',true); }
        else stop('Respuesta recibida. Recarga antes de enviar otra.',false);
        return;
      }
      if (code===200 && data && data.state==='failed') { stop('No se pudo completar. No se reenviará.',false); return; }
      state.textContent='Esperando respuesta de Jarvis.';
      wait=code===200?1500:Math.min(wait*2,12000);
      window.setTimeout(function () { poll(id); },wait);
    });
  }
  form.addEventListener('submit',function (e) {
    e.preventDefault();
    if (busy || !input.value.trim()) return;
    busy=true; button.disabled=true; started=Date.now(); wait=1500;
    state.textContent='Enviando a Jarvis.';
    request('POST','/sesion/jarvis/enviar','nonce='+encodeURIComponent(nonce.value)+'&texto='+encodeURIComponent(input.value),function (code,data) {
      if (code!==202 || !data || !/^[a-f0-9]{32}$/.test(data.id||'')) {
        stop('No se confirmó el envío. No lo vuelvas a enviar.',false); return;
      }
      input.value='';
      poll(data.id);
    });
  },false);
}());
