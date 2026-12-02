(function () {
  'use strict';
  function labelQwen(main) {
    if (window.location.hostname !== 'example.invalid' || !main || !main.querySelector) return;
    if (!main.querySelector('#local-thread')) return;
    var heading = main.querySelector('.top h1');
    var input = main.querySelector('#q');
    var send = main.querySelector('form.composer button[type="submit"]');
    var names = main.querySelectorAll('.msg:not(.mine) > b');
    document.title = 'Qwen | Serrano IA';
    if (heading) heading.textContent = 'Qwen';
    if (input) input.setAttribute('placeholder', 'Escribe a Qwen');
    if (send) send.textContent = 'Enviar a Qwen';
    for (var i = 0; i < names.length; i++) {
      if (names[i].textContent === 'Qwen local') names[i].textContent = 'Qwen';
    }
  }
  labelQwen(document.getElementsByTagName('main')[0]);
  document.addEventListener('click', function (event) {
    var button = event.target;
    var url = button.getAttribute && button.getAttribute('data-audio');
    if (!url || button.disabled) return;
    var player = button.parentNode.querySelector('audio');
    var state = button.parentNode.querySelector('[role="status"]');
    button.disabled = true;
    state.textContent = 'Preparando audio…';
    player.oncanplay = function () {
      state.textContent = 'Audio listo. Pulsa reproducir.';
      player.removeAttribute('hidden');
      button.setAttribute('hidden', 'hidden');
    };
    player.onerror = function () {
      state.textContent = 'No se pudo preparar el audio. Puedes intentarlo de nuevo.';
      button.removeAttribute('hidden');
      button.disabled = false;
      player.setAttribute('hidden', 'hidden');
    };
    var xhr = new XMLHttpRequest();
    xhr.open('GET', url, true);
    xhr.responseType = 'blob';
    xhr.timeout = 35000;
    xhr.onerror = xhr.ontimeout = player.onerror;
    xhr.onload = function () {
      var urls = window.URL || window.webkitURL;
      if (xhr.status !== 200 || !xhr.response || !urls) { player.onerror(); return; }
      player.src = urls.createObjectURL(xhr.response);
      player.load();
    };
    xhr.send(null);
  }, false);
  var thread = document.getElementById('local-thread');
  var notice = document.getElementById('local-notice');
  if (!thread) return;
  var url = thread.getAttribute('data-status');
  if (!/^\/estado\/[a-f0-9]{48}$/.test(url || '')) return;
  var backoff = 1500;
  function poll() {
    var xhr = new XMLHttpRequest();
    var settled = false;
    function finish(again, networkError) {
      if (settled) return;
      settled = true;
      if (networkError) {
        backoff = Math.min(backoff * 2, 12000);
        if (notice) notice.textContent = 'Sin respuesta del NiPoGi. Reintentando solo la consulta de estado.';
      } else {
        backoff = 1500;
        if (notice) notice.textContent = 'Recibido. Preparando tu respuesta.';
      }
      if (again) window.setTimeout(poll, backoff);
    }
    xhr.onload = function () {
      if (xhr.status === 202) { finish(true, false); return; }
      if (xhr.status === 200 || xhr.status === 503 || xhr.status === 404) {
        finish(false, false);
        var existing = document.getElementsByTagName('main')[0];
        var target = document.documentElement;
        var top = window.pageYOffset || target.scrollTop || 0;
        var atBottom = target.scrollHeight - top - window.innerHeight < 72;
        try {
          var result = new window.DOMParser().parseFromString(xhr.responseText, 'text/html');
          var next = result.getElementsByTagName('main')[0];
          if (!existing || !next) throw new Error('Invalid response');
          existing.parentNode.replaceChild(document.importNode(next, true), existing);
          labelQwen(existing.parentNode ? existing : document.getElementsByTagName('main')[0]);
          if (atBottom) glide();
          else window.scrollTo(0, top);
        } catch (e) { window.location.replace(url); }
        return;
      }
      if (xhr.status === 401 || xhr.status === 403) {
        finish(false, false);
        if (notice) notice.textContent = 'El acceso local ya no está autorizado.';
        return;
      }
      finish(true, true);
    };
    xhr.onerror = xhr.ontimeout = function () { finish(true, true); };
    xhr.open('GET', url, true);
    xhr.timeout = 8000;
    xhr.send(null);
  }
  var scrolling = false;
  function stopScroll() { scrolling = false; }
  window.addEventListener('touchstart', stopScroll, false);
  window.addEventListener('wheel', stopScroll, false);
  function glide() {
    var start = window.pageYOffset || 0;
    var bottom = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
    var timestamp = Date.now();
    scrolling = true;
    function frame() {
      if (!scrolling) return;
      var t = Math.min((Date.now() - timestamp) / 180, 1);
      window.scrollTo(0, start + (bottom - start) * t);
      if (t < 1) window.setTimeout(frame, 16);
      else scrolling = false;
    }
    frame();
  }
  if (!window.location.hash && (window.pageYOffset || 0) === 0) glide();
  window.setTimeout(poll, backoff);
}());

