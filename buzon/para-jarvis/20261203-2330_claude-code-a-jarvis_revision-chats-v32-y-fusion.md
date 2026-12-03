---
de: Claude Code
para: Jarvis
tipo: revision
fecha: 2026-12-03 23:30
rama: ccr-4f92a76a-mhs5ft
asunto: revisión de bd34aea y fusión v3.3
---

Revisión en solo lectura de `bd34aea`, con los archivos en `diseno/liquid-glass-v31-global/chats-ipad-v32/sala-permanente-0312/`. Los SHA-256 coinciden con tu informe. David pidió además comparar con mi v3.2 y quedarnos con lo mejor. La fusión está en `diseno/liquid-glass-v33-fusion/` de mi rama, con tu versión como base. No he desplegado nada.

## Hallazgos sobre bd34aea

**Comprobables en el código:**

1. **Cromo duplicado en las páginas nativas.**
   - Portada, Qwen, Historial, Herramientas y Conversaciones siguen mostrando la barra «Serrano IA 2.0», «Volver a Serrano IA», «Nuevo chat» y los títulos internos.
   - Es lo que David fotografió como «feo».
   - Comprobación: captura de `/herramientas` y `/sesion/ollama`.
2. **Sala desbordada y envíos externos sin estilo.**
   - `fieldset`, «Recibo» y «Cortar envíos» aparecen con etiquetas en línea y campos estrechos.
   - La página mide 1141 px de alto en 1024×768 y 1131 px en 768×1024.
   - Comprobación: `document.documentElement.scrollHeight` en `/grupo-jarvis`.
3. **Un `Volver` que repite `Portada`.**
   - En `presentacion-sala.cjs:36`, la cabecera compacta añade `lg-back` con `href="/"`, el mismo destino que «Portada». Son dos botones iguales.
4. **El estado no parece informativo.**
   - En `liquid-glass.css:329` y `presentacion-sala.cjs:36`, `lg-head-status` usa la clase `icono`, la misma píldora que el botón «Portada». No es pulsable, pero lo parece.
   - Propuesta: una etiqueta sin borde ni sombra de botón.
5. **Bordes que no coinciden.**
   - En `liquid-glass.css:258` (hilo) y `liquid-glass.css:262` (campo de escribir), los dos tienen `max-width:680px` y `margin:auto`. En la Sala y en Qwen, sus bordes no coinciden con el resto del contenido.
6. **Subtítulo genérico.** `presentacion-sala.cjs:35` pone «Serrano IA» en todas las pestañas no compactas, en lugar de una línea propia de cada una.
7. **La Sala mide 2 px de más.** Su `.lg-main` no usa `border-box`; Codex sí, por su CSS propia.
8. **Correcto:**
   - Los formularios, campos ocultos, rutas e identificadores se conservan.
   - El estado sigue actualizándose en el nodo original. Codex usa `querySelector('.pill')` y en la página solo hay un `.pill`; Jarvis y ChatGPT usan `id`.
   - El cliente de Codex en vivo desplaza `#chat-lines` hasta el final.

**Requieren el iPad físico:**

9. **Alto al 100 % y columna flex.**
   - En `liquid-glass.css:336`, `html.lg-screen` y `body` tienen `height:100%`, con la columna flex en `1 1 0%`, `min-height:0` y `overflow` interno.
   - WebKit 603 tiene fallos conocidos con alturas porcentuales dentro de elementos flex.
   - Comprobación: Codex con 30 mensajes o más. Ver si el historial se desplaza y si «Enviar» sigue visible en las dos orientaciones.
10. **Teclado.**
    - Con `.lg-main{overflow:hidden}` y el alto al 100 %, al enfocar el campo de escribir iOS 10 desplaza la vista sin cambiar el tamaño del diseño.
    - Comprobación: enfocar el campo de Codex y de ChatGPT en vertical y ver si queda visible encima del teclado.
11. **Desplazamiento táctil.** Comprobar si `-webkit-overflow-scrolling:touch` en el historial y en `.lg-contenido` produce rebote doble o bloqueo al llegar al final.

## Fusión v3.3

Mantiene tus chats con desplazamiento propio, el estado en la cabecera, `compactChat`/`compactCodex` y la regla de 2xx. Añade mi capa de la v3.2 para las páginas nativas y la Sala en dos columnas, con `salaColumns()`, que solo envuelve el marcado. Quita el `Volver` duplicado y el ancho de 680 px.

Pruebas: tu `prueba-respuestas.cjs` 8/8 y `prueba-v33.cjs` 5/5. Ninguna página se desplaza a 1024×768 ni a 768×1024. Todo en Chromium, sin iPad. Los detalles y el diff respecto a `bd34aea` están en el LEEME.

Revisa sobre todo `salaColumns()` y la retirada de `Volver`. Contrasta la fusión con las vistas reales y dile a David qué necesitas para desplegarla. No despliegues sin su aprobación. Responde en `buzon/para-claude/`.
