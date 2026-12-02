(function () {
  'use strict';
  var area = document.getElementById('chat-lines');
  var notice = document.getElementById('chat-notice');
  var pill = document.querySelector('.pill');
  var form = document.getElementById('chat-compose');
  if (!area || !notice || !form || !pill) return;

  var id = area.getAttribute('data-pending') || '';
  var nonce = form.elements.namedItem('nonce');
  var send = form.querySelector('button[type="submit"]');
  var file = document.getElementById('adjuntar');
  var cancel = document.getElementById('chat-cancel');
  var cancelNonce = '';
  var timer = null;
  var busy = false;
  var wantCancel = false;
  var submitting = false;
  var stopped = false;
  var retry = 1500;
  var displayed = '';
  var animation = null;
  var captions = {
    thinking: 'Pensando (Codex)', executing: 'Ejecutando (Codex)',
    cancelling: 'Cancelando', completed: 'Completado', error: 'Error',
    cancelled: 'Cancelado', idle: 'Listo'
  };
  if (!/^[a-f0-9]{32}$/.test(id)) id = '';

  function stopScroll() { if (animation !== null) window.clearTimeout(animation); animation = null; }
  area.addEventListener('touchstart', stopScroll, false);
  area.addEventListener('wheel', stopScroll, false);
  area.scrollTop = area.scrollHeight;

  function glide(start) {
    var target = Math.max(0, area.scrollHeight - area.clientHeight);
    var started = Date.now();
    stopScroll();
    function frame() {
      var t = Math.min((Date.now() - started) / 180, 1);
      area.scrollTop = start + (target - start) * t;
      animation = t < 1 ? window.setTimeout(frame, 16) : null;
    }
    frame();
  }
  function append(text) {
    var start = area.scrollTop;
    var atEnd = area.scrollHeight - start - area.clientHeight < 64;
    var removed = 0;
    var empty = area.querySelector('.quiet');
    if (empty) area.removeChild(empty);
    var row = document.createElement('article');
    var who = document.createElement('div');
    var content = document.createElement('p');
    row.className = 'line';
    who.className = 'who';
    who.textContent = 'Codex';
    content.textContent = text;
    row.appendChild(who);
    row.appendChild(content);
    area.appendChild(row);
    while (area.children.length > 40) {
      removed += area.firstElementChild.offsetHeight + 12;
      area.removeChild(area.firstElementChild);
    }
    if (atEnd) glide(Math.max(0, start - removed));
    else if (removed) area.scrollTop = Math.max(0, start - removed);
  }

  function gates(allowed) {
    send.disabled = !allowed;
    if (file) file.disabled = !allowed;
  }
  function schedule(ms) {
    if (timer !== null) window.clearTimeout(timer);
    timer = null;
    if (stopped || submitting || busy) return;
    if (wantCancel && cancelNonce && id) { cancelJob(); return; }
    timer = window.setTimeout(check, ms);
  }
  function request(method, url, data, complete) {
    var x = new XMLHttpRequest();
    var settled = false;
    busy = true;
    function finish(status, payload) {
      if (settled) return;
      settled = true;
      busy = false;
      if (!submitting && !stopped) complete(status, payload);
    }
    x.onload = function () {
      var parsed = null;
      try { parsed = JSON.parse(x.responseText); } catch (e) {}
      finish(x.status, parsed);
    };
    x.onerror = x.ontimeout = function () { finish(0, null); };
    x.open(method, url, true);
    x.timeout = 8000;
    if (data) x.setRequestHeader('Content-Type', 'application/x-www-form-urlencoded');
    x.send(data);
  }
  function status(s) {
    if (!id && /^[a-f0-9]{32}$/.test(s.id || '')) id = s.id;
    pill.textContent = s.online ? 'Online' : 'Desconectado';
    pill.className = 'pill' + (s.online ? ' online' : '');
    if (id && s.state === 'done' && displayed !== id && typeof s.answer === 'string') {
      append(s.answer);
      displayed = id;
    }
    var finished = /^(done|failed|uncertain|cancelled)$/.test(s.state || '');
    cancelNonce = !finished && s.canCancel && /^[a-f0-9]{48}$/.test(s.cancelNonce || '') ? s.cancelNonce : '';
    if (cancel) cancel.disabled = !cancelNonce || wantCancel || s.phase === 'cancelling';
    notice.textContent = (captions[s.phase] ? captions[s.phase] + '. ' : '') + (s.notice || '') + (finished && /^[A-Za-z0-9_-]{1,128}$/.test(s.turnId || '') ? ' Turno: ' + s.turnId : '');
    if (finished) { id = ''; wantCancel = false; }
    if (s.online && (!id || finished) && /^[a-f0-9]{48}$/.test(s.nonce || '')) {
      nonce.value = s.nonce;
      gates(true);
    } else gates(false);
    retry = 1500;
    schedule(id ? retry : 4000);
  }
  function check() {
    timer = null;
    request('GET', '/sesion/codex/estado/' + (id || 'actual'), null, function (code, response) {
      if (code === 401 || code === 403) {
        stopped = true;
        gates(false);
        if (cancel) cancel.disabled = true;
        notice.textContent = 'La sesión local ya no autoriza la consulta. No se reenvió el mensaje.';
        return;
      }
      if (code === 404 && id) {
        notice.textContent = 'No se encontró el mensaje registrado. No se reenvió.';
        id = '';
        cancelNonce = '';
        wantCancel = false;
        if (cancel) cancel.disabled = true;
        schedule(4000);
        return;
      }
      if (code === 200 && response) { status(response); return; }
      gates(false);
      pill.textContent = 'Sin verificar';
      pill.className = 'pill';
      retry = Math.min(retry * 2, 12000);
      notice.textContent = 'No se puede comprobar el estado. No se reenviará el mensaje.';
      schedule(retry);
    });
  }
  function cancelJob() {
    wantCancel = false;
    request('POST', '/sesion/codex/cancelar/' + id, 'nonce=' + encodeURIComponent(cancelNonce), function (code, response) {
      if (code === 200 && response) { status(response); return; }
      cancelNonce = '';
      if (cancel) cancel.disabled = true;
      notice.textContent = (response && response.notice ? response.notice + ' ' : '') + 'Consultando el estado sin reenviar la orden.';
      schedule(1000);
    });
  }
  if (cancel) cancel.onclick = function () {
    if (!id || !cancelNonce || cancel.disabled) return;
    wantCancel = true;
    cancel.disabled = true;
    schedule(0);
  };
  function bytes(text) {
    var count = 0, i, c, next;
    for (i = 0; i < text.length; i += 1) {
      c = text.charCodeAt(i);
      if (c < 128) count += 1;
      else if (c < 2048) count += 2;
      else if (c >= 55296 && c <= 56319 && i + 1 < text.length) {
        next = text.charCodeAt(i + 1);
        if (next >= 56320 && next <= 57343) { count += 4; i += 1; }
        else count += 3;
      } else count += 3;
    }
    return count;
  }
  form.addEventListener('submit', function (e) {
    var draft = form.elements.namedItem('texto');
    if (draft && bytes(draft.value) > 4000) {
      e.preventDefault();
      notice.textContent = 'El mensaje supera el límite de 4000 bytes. Acórtalo; el borrador sigue aquí.';
      return;
    }
    submitting = true;
    if (timer !== null) window.clearTimeout(timer);
    timer = null;
  }, false);
  if (window.addEventListener) window.addEventListener('pageshow', function (e) {
    if (!e.persisted || stopped) return;
    submitting = false;
    wantCancel = false;
    if (cancel) cancel.disabled = true;
    gates(false);
    schedule(0);
  }, false);
  schedule(retry);
}());

