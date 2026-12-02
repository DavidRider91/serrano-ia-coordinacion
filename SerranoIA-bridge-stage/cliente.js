(function () {
  'use strict';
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

