(function () {
  'use strict';
  var id = null;
  var busy = false;
  var timer = null;
  function get(name) { return document.getElementById(name); }
  function cancelTimer() {
    if (timer !== null) window.clearTimeout(timer);
    timer = null;
  }
  function request(method, path, payload, callback) {
    if (busy) return;
    cancelTimer();
    busy = true;
    var x = new XMLHttpRequest();
    var finished = false;
    function finish(error, data) {
      if (finished) return;
      finished = true;
      busy = false;
      get('local').disabled = false;
      get('queue').disabled = false;
      get('check').disabled = !id;
      if (error) get('status').textContent = error;
      else callback(data);
    }
    get('local').disabled = true;
    get('queue').disabled = true;
    get('check').disabled = true;
    x.open(method, path, true);
    x.timeout = 160000;
    x.setRequestHeader('Authorization','Bearer '+get('token').value);
    if (payload) x.setRequestHeader('Content-Type', 'application/json');
    x.onload = function () {
      var data;
      try { data = JSON.parse(x.responseText); } catch (e) { finish('Respuesta inesperada.'); return; }
      if (x.status < 200 || x.status >= 300 || data.error) finish(data.error || 'Solicitud rechazada.');
      else finish(null, data);
    };
    x.onerror = x.ontimeout = function () { finish('No se pudo conectar. No se repetirá el envío.'); };
    x.send(payload ? JSON.stringify(payload) : null);
  }
  function check() {
    if (!id) return;
    request('GET','/jobs/'+id,null,function (p) {
      get('status').textContent = p.state + (p.result ? '\n' + p.result : '');
      if (p.state === 'queued' || p.state === 'running') timer = window.setTimeout(check, 2500);
    });
  }
  get('check').disabled = true;
  get('local').onclick = function () {
    get('status').textContent = 'Esperando…';
    request('POST','/local',{text:get('msg').value},function (p) { get('status').textContent = p.answer; });
  };
  get('queue').onclick = function () {
    if (!window.confirm('¿Poner solo este texto en la cola de trabajo?')) return;
    get('status').textContent = 'Esperando…';
    request('POST','/jobs',{text:get('msg').value,confirm:true},function (p) {
      id = p.id;
      get('check').disabled = false;
      get('status').textContent = 'En cola: '+id;
      timer = window.setTimeout(check, 1500);
    });
  };
  get('check').onclick = check;
}());

