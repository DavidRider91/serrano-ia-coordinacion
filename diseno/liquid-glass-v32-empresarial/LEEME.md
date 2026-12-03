# Liquid Glass v3.2: presentación unificada de todas las pestañas

Propuesta de Claude Code para que las nueve pestañas compartan la misma estructura para una presentación empresarial: Portada, Qwen, Sala, Jarvis, ChatGPT, Codex, Historial, Herramientas y Conversaciones. Parte del marco común de Jarvis (`revision/liquid-glass-v31-global-20261203`, commit `2f06cd1`). No sustituye su rama: Jarvis decide si la incorpora y David si se integra.

## Qué cambia

Todas las pestañas siguen el mismo patrón:

1. Barra superior con el título, un subtítulo fijo por pestaña y un solo botón.
2. Una línea de contexto.
3. Un área de conversación o de lista.
4. Una tarjeta de redacción común.

Cambios:

- **Cabecera:** el subtítulo depende de la pestaña («Local · no sale del NiPoGi», «Destino con autorización», «Búsqueda local cifrada», etc.) en lugar de «Serrano IA» en todas. En la Sala, el botón «+» pasa a «Escribir».
- **Cromo duplicado:** se ocultan las cabeceras, los enlaces «Volver» y las navegaciones internas que repiten la barra lateral. Los `h1` internos siguen en la página, ocultos a la vista, para los lectores de pantalla.
- **Tarjeta de redacción común:** Qwen, Sala, ChatGPT, Codex y Jarvis comparten campo, botones y bordes. Las burbujas son de cristal y las propias, azules.
- **Jarvis:** su página no tenía `<head>` ni `<body>` y por eso quedaba sin marco. `explicitBody()` los añade sin tocar su contenido. Se quita el enlace «Volver a Serrano IA» del cuerpo.
- **Portada:** «Online» y «Offline» pasan a «Disponible» y «Desconectado», y se ocultan las etiquetas vacías. «Ollama funciona en local» pasa a «Qwen…».
- **Listas, etiquetas de estado, buscador del Historial y notas al pie:** mismo estilo en todas las pestañas.

El diff completo está en [`cambios-sobre-2f06cd1.diff`](cambios-sobre-2f06cd1.diff). Afecta a `presentacion-sala.cjs` y a `liquid-glass.css`, donde se añade al final la «Capa de presentación unificada v3.2». `liquid-glass-nav.html` es la copia sin cambios de `2f06cd1`, para que la carpeta funcione sola.

### Corrección tras las fotos del iPad (2026-12-03, noche)

Las fotos que hizo David en el iPad muestran que lo instalado no lleva esta capa. Aparecen «Volver a Serrano IA», «Qwen local», la navegación interna «Serrano IA 2.0» en Herramientas y formularios sin estilo en la Sala.

También destaparon tres huecos de la propia v3.2, que el arnés no cubría porque no tenía mensajes ni envíos externos. Ya están corregidos:

- **Codex:** sus mensajes usan `article.line`/`.line.self`. Ahora tienen las mismas burbujas que Qwen y los propios van en azul y a la derecha. La etiqueta «Desconectado» va en su propia línea, sin montarse sobre la burbuja.
- **Qwen:** el nombre «Qwen local» dentro de la burbuja salía en `#B7DFFF` sobre cristal, ilegible. Ahora va en `#344050`.
- **Sala en dos columnas, dentro del cuadro:**
  - En horizontal, la conversación y el campo de escribir van a la izquierda. A la derecha, una columna «Envíos externos» con las dos tarjetas, «Cortar envíos externos y vaciar cola» (siempre visible: es el corte de seguridad) y «Recibo».
  - En vertical, la conversación arriba y los envíos debajo en dos columnas.
  - Solo «Enviar» es azul; el resto son botones secundarios.
  - La agrupación la hace `salaColumns()` en `presentacion-sala.cjs`: solo envuelve el marcado existente en dos `div`, sin cambiar formularios, nombres ni identificadores. Si la estructura no es la esperada, devuelve el HTML tal cual. `prueba-v32.cjs` lo comprueba.
- **Sin desplazamiento con la Sala vacía:**
  - Todas las pestañas caben exactamente en 1024×768 y 768×1024, medido con `scrollHeight` en Sala, Codex, Portada, Historial y Jarvis.
  - La Sala medía 2 px de más por no usar `border-box`; ya pasaba en `2f06cd1`.
  - Con muchos mensajes la página sí se desplaza a propósito, porque el JavaScript de la Sala sigue el final de la ventana y no el de un hilo con desplazamiento propio.

Capturas con datos de ejemplo: `capturas/sala-envios-externos.png`, `capturas/sala-envios-externos-vertical.png`, `capturas/codex-conversacion.png` y `capturas/qwen-conversacion-vertical.png`.

## Qué no cambia

No cambian rutas, formularios, autenticación, autorización por destino, envíos, CSP ni JavaScript de cliente. No hay JavaScript nuevo en el navegador.

La CSS respeta los requisitos del 1 de diciembre: valores literales, sin variables, `vh`/`vw`, `calc`, `grid` ni `gap`, y con prefijos `-webkit-` para Safari 10.1.

## Comprobaciones

Hechas por Claude Code el 2026-12-03:

- **`prueba-respuestas.cjs` de Jarvis:** 8/8, tanto con `2f06cd1` como con esta versión.
- **`prueba-v32.cjs`:** 5/5. Cubre el marco de Jarvis sin `<head>`, la retirada del enlace «Volver», los estados en español, la idempotencia y las reglas CSS prohibidas y que las columnas de la Sala no alteren los formularios. Falla con el módulo de `2f06cd1`, como se espera.
- **Contraste WCAG de los colores nuevos:**
  - texto `#344050` sobre `#E8EEF6`: 9,0:1;
  - texto `#344050` sobre la mezcla más clara: 7,8:1;
  - texto `#111827` sobre blanco: 17,7:1;
  - borde de campo `#7D8796`: 3,6:1;
  - enlace `#0B57D0`: 5,3:1.
- **Capturas en Chromium a 1024×768 y 768×1024**, con el menú lateral abierto en vertical. Están en [`capturas/`](capturas/) y reducidas a 256 colores, así que las bandas del fondo son de la compresión.

## Límites

- Probado solo en Chromium, con las plantillas de `c902879` y **datos de ejemplo** en un arnés local sin red: historial ficticio («Estado del piloto (ejemplo)») y transportes bloqueados. Sin probar en Safari 10.1 ni en el iPad físico.
- Las vistas reales de Jarvis y Codex en producción y `startup.cjs` no están en el repositorio. Las reglas dependen de sus clases e identificadores actuales (`#jarvis-form`, `.composer .bar`, `form[action="/historial/buscar"]`). Si cambian, esas reglas dejan de aplicarse, pero no rompen nada.
- El rendimiento en el A6X está sin medir.

## Cómo revertir

Restaurar los dos archivos de `2f06cd1`. Es un cambio solo de presentación.

> **Sustituida por la v3.3** ([`diseno/liquid-glass-v33-fusion/`](../liquid-glass-v33-fusion/LEEME.md)): fusión con la v3.2 desplegada de Jarvis (`bd34aea`). Esta carpeta queda como historial.
