/* Cliente para Safari de iOS 10. */
(function () {
  'use strict';
  function byId(id) { return document.getElementById(id); }
  var form = byId('composer');
  var input = byId('prompt');
  var tokenField = byId('token');
  var button = byId('submit');
  var conversation = byId('conversation');
  var messages = byId('messages');
  var state = byId('state');
  var notice = byId('notice');
  var tracker = null;
  var timer = null;
  var pendingRequest = false;
  var backoff = 1000;
  var runningNotice = 'Una consulta enviada no se puede cancelar. Puedes seguir aquí su estado.';
  var hiddenProperty = 'hidden' in document ? 'hidden' : 'webkitHidden';
  var visibilityEvent = hiddenProperty === 'hidden' ? 'visibilitychange' : 'webkitvisibilitychange';

  function validToken(value) {
    return typeof value === 'string' && /^[a-f0-9]{48}$/.test(value);
  }

  function enable(enabled) {
    input.disabled = !enabled;
    button.disabled = !enabled;
  }

  function display(label, detail) {
    state.textContent = label;
    notice.textContent = detail || '';
  }

  function appendMessage(label, content, className) {
    var top = conversation.scrollTop;
    var follow = conversation.scrollHeight - conversation.clientHeight - top <= 48;
    var item = document.createElement('li');
    var who = document.createElement('strong');
    var body = document.createElement('p');
    var originalHeight;
    byId('empty').hidden = true;
    if (messages.children.length >= 40) {
      originalHeight = conversation.scrollHeight;
      messages.removeChild(messages.firstChild);
      top = Math.max(0, top - Math.max(0, originalHeight - conversation.scrollHeight));
    }
    item.className = className;
    who.textContent = label;
    body.textContent = content;
    item.appendChild(who);
    item.appendChild(body);
    messages.appendChild(item);
    conversation.scrollTop = follow ? conversation.scrollHeight : top;
  }

  function stopTimer() {
    if (timer !== null) {
      window.clearTimeout(timer);
      timer = null;
    }
  }

  function schedule(delay) {
    stopTimer();
    if (tracker && !pendingRequest && !document[hiddenProperty]) {
      timer = window.setTimeout(poll, delay);
    }
  }

  function exchange(method, path, payload, callback) {
    var xhr;
    var finished = false;
    function finish(status, data) {
      if (finished) { return; }
      finished = true;
      pendingRequest = false;
      callback(status, data);
    }
    pendingRequest = true;
    try {
      xhr = new XMLHttpRequest();
      xhr.open(method, path, true);
      xhr.timeout = 12000;
      xhr.onload = function () {
        var result = null;
        try { result = JSON.parse(xhr.responseText); } catch (ignore) {}
        finish(xhr.status, result);
      };
      xhr.onerror = xhr.onabort = xhr.ontimeout = function () { finish(0, null); };
      if (method === 'POST') {
        xhr.setRequestHeader('Content-Type', 'application/json');
        xhr.setRequestHeader('X-Serrano-ChatGPT', '1');
      }
      xhr.send(payload);
    } catch (ignore) {
      finish(0, null);
    }
  }

  function terminal(label, detail, nextToken) {
    var ready = validToken(nextToken) && nextToken !== tracker;
    stopTimer();
    tracker = null;
    tokenField.value = ready ? nextToken : '';
    enable(ready);
    byId('reload').hidden = ready;
    display(label, detail);
  }

  function uncertain() {
    display('Consultando el estado', 'Se ha interrumpido la comunicación. Se consultará el estado del envío sin repetirlo.');
    schedule(backoff);
    backoff = Math.min(8000, backoff * 2);
  }

  function update(data) {
    if (!data || typeof data !== 'object') { uncertain(); return; }
    if (data.state === 'pensando' || data.state === 'ejecutando') {
      display(data.state === 'pensando' ? 'Pensando' : 'Ejecutando', runningNotice);
      backoff = 1000;
      schedule(1200);
    } else if (data.state === 'completado' && typeof data.text === 'string') {
      appendMessage('Serrano IA Bot', data.text, 'answer');
      terminal('Completado', data.partial ? 'Respuesta parcial del proveedor.' : '', data.nextToken);
    } else if (data.state === 'error') {
      terminal('Error', typeof data.message === 'string' ? data.message : 'La consulta ha terminado con un error.', data.nextToken);
    } else {
      uncertain();
    }
  }

  function poll() {
    timer = null;
    if (!tracker || pendingRequest || document[hiddenProperty]) { return; }
    exchange('GET', '/sesion/chatgpt/estado/' + tracker, null, function (status, data) {
      if (status === 404 || status === 410) {
        terminal('Estado no disponible', 'El envío no consta o su estado ha caducado. Vuelve a abrir ChatGPT para escribir otra consulta.');
      } else if (status === 401 || status === 403) {
        terminal('Acceso restringido', 'Vuelve a abrir el acceso autorizado para comprobar tus credenciales.');
      } else if (status === 200) {
        update(data);
      } else {
        uncertain();
      }
    });
  }

  form.addEventListener('submit', function (event) {
    var prompt;
    var bytes;
    event.preventDefault();
    if (button.disabled || tracker || !validToken(tokenField.value)) { return; }
    prompt = input.value.replace(/^\s+|\s+$/g, '');
    try { bytes = encodeURIComponent(prompt).replace(/%[0-9A-F]{2}/gi, 'x').length; } catch (ignore) { bytes = NaN; }
    if (!prompt || !(bytes <= 4000)) {
      display('Revisa el mensaje', 'Escribe un mensaje de entre 1 y 4000 bytes en UTF-8.');
      return;
    }
    tracker = tokenField.value;
    backoff = 1000;
    enable(false);
    appendMessage('Tú', prompt, 'question');
    input.value = '';
    display('Pensando', runningNotice);
    exchange('POST', '/sesion/chatgpt/enviar', JSON.stringify({token: tracker, prompt: prompt}), function (status, data) {
      if (status === 202) {
        update(data);
      } else if (status >= 400 && data && data.state === 'error') {
        update(data);
      } else {
        uncertain();
      }
    });
  });

  document.addEventListener(visibilityEvent, function () {
    if (document[hiddenProperty]) { stopTimer(); } else { schedule(0); }
  });

  if (form.getAttribute('data-availability') === 'abierto' && validToken(tokenField.value)) {
    display('Listo', '');
    enable(true);
  } else {
    display('Acceso cerrado', 'El envío de consultas está desactivado.');
    enable(false);
  }
}());