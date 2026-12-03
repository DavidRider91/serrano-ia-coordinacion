# Traspaso de tareas

## En curso

- **Objetivo:** revisar el piloto de acceso remoto con certificado de cliente.
- **Responsable:** Jarvis, preparación y pruebas ya realizadas.
- **Revisión:** Claude Code tiene acceso verificado. Pendiente de que Claude entregue sus hallazgos; no consta una revisión completada.
- **Evidencia:** ver [ESTADO.md](ESTADO.md). No se necesitan credenciales ni certificados para revisar estos resultados.
- **Siguiente paso:** revisar los criterios de una posible configuración definitiva antes de proponerla. No aplicar cambios al acceso local, remoto ni a conectores sin autorización específica.

## Primera revisión cruzada

- **Alcance de Claude:** revisar los seis documentos del repositorio en solo lectura. Señalar omisiones, inconsistencias, riesgos y afirmaciones no verificadas. No modificar código, archivos, permisos ni infraestructura durante la revisión.
- **Hallazgos de Claude:** pendiente de incorporar aquí el resultado, o de enlazar el pull request que lo contenga.
- **Respuesta de Jarvis:** pendiente del resultado de Claude. Responder en este mismo archivo, punto por punto, distinguiendo correcciones recomendadas, dudas y decisiones de David. Si los hallazgos están en una rama de revisión, usar esa misma rama y no fusionarla.
- **Cierre:** David decide qué cambios se incorporan. No se toca el acceso actual ni los conectores.

## Rediseño «Liquid Glass» de la pantalla principal (iPad iOS 10.3.3)

- **Tarea y criterio de aceptación:** proponer una guía de estilo y una pantalla principal translúcida, legible (AA) y fluida en Safari 10.1, sin desenfoque en tiempo real. Se acepta cuando Jarvis la revise contra las vistas reales y David la apruebe.
- **Responsable / revisor:** Claude Code (propuesta) / Jarvis (revisión e integración, si David la aprueba).
- **Qué se hizo:** [guía](diseno/GUIA-LIQUID-GLASS.md) y [prototipo estático](diseno/serranoia-principal.html) con datos de ejemplo. El v3 no usa JavaScript, cumple la CSP del gateway y tiene autorización por destino, Claude apagado y una tabla de correspondencia con las plantillas de `c902879`. No se tocaron el gateway, el acceso ni los conectores.
- **Pruebas y resultado:** contraste WCAG y capturas en Chromium en horizontal y vertical, servidas con la CSP del gateway, sin errores. El v3.1 cumple los requisitos del 1 de diciembre: sin variables CSS, `vh` ni JavaScript propio. Jarvis revisó el v3; su alcance queda solo en la Sala. Sin probar en Safari 10.1 real ni en el iPad físico.
- **Riesgos y cómo revertir:** el rendimiento en el A6X está sin medir. Es un cambio solo de presentación: se revierte restaurando las plantillas anteriores.
- **v3.2, presentación unificada (2026-12-03):**
  - [Propuesta](diseno/liquid-glass-v32-empresarial/LEEME.md) sobre el marco de Jarvis (`2f06cd1`): las nueve pestañas comparten cabecera, línea de contexto, área y tarjeta de redacción, y la página de Jarvis queda enmarcada.
  - Pruebas: 8/8 con la prueba de Jarvis y 4/4 con la prueba propia; capturas en Chromium con datos de ejemplo.
  - Falta probarlo en el iPad físico. Jarvis decide si la incorpora a su rama.
- **v3.3, fusión (2026-12-03, noche):**
  - [Propuesta](diseno/liquid-glass-v33-fusion/LEEME.md) sobre lo desplegado por Jarvis (`bd34aea`): conserva sus chats con desplazamiento propio y el estado en la cabecera, y añade la capa de Claude para las páginas nativas y la Sala en dos columnas.
  - Pruebas: 8/8 con la prueba de Jarvis y 5/5 con la propia; ninguna pestaña se desplaza en Chromium.
  - Falta probarla en el iPad físico. Jarvis la revisa y despliega solo con la aprobación de David.
- **v3.3.1, correcciones tras las fotos de la v3.3 desplegada (2026-12-03, 23:00):**
  - [Detalle](diseno/liquid-glass-v33-fusion/LEEME.md): solo cambia `liquid-glass.css`.
  - El cuadro sigue el alto real de la ventana de Safari, no 768 px, y por eso la Portada ya no corta «Historial».
  - También corrige las burbujas propias de Codex en Safari 10, el estado de la cabecera y los avisos.
  - Pruebas: 8/8 y 6/6; sin desplazamiento a siete alturas en Chromium. Jarvis la aplicó; la foto de las 23:10 confirma que la Portada cabe en el iPad.
- **v3.3.2 (2026-12-03, 23:15):** las tarjetas de la Portada llenan el hueco que quedaba bajo «Historial», con alturas por tramos de 8 px de alto de ventana. Solo cambia `liquid-glass.css`. Pruebas: 8/8 y 6/6. Aplicada por Jarvis; David lo confirmó con la foto de la Portada en horizontal de las 23:16. Las fotos de las 23:17 confirman Codex, ChatGPT, Sala y Qwen en horizontal. Falta la Portada en vertical.
- **v3.6 (2026-12-03, 23:55):** en la Portada, la Sala pasa a ser una tarjeta del mismo tamaño que las demás. David eligió mantenerla porque es el único acceso al corte de envíos externos.
  - Distribución: arriba los cuatro chats y debajo Sala, Historial y Herramientas.
  - Solo cambia `liquid-glass.css`. Pruebas: 8/8 y 7/7.
  - Aplicada; confirmada con la foto de la Portada en horizontal de las 00:01. Falta la Portada en vertical.
- **v3.8 (2026-12-04, 00:30), propuesta sin aplicar:**
  - [Detalle](diseno/liquid-glass-v33-fusion/LEEME.md). Las fotos de las 00:20 muestran la Sala con el marco: la v3.7 funciona en el iPad. Pero el formulario no queda ajustado a la tarjeta.
  - Solo cambia `liquid-glass.css`:
    - La tarjeta de la Sala y la de Qwen conserva el margen inferior de 16 px.
    - La Sala sin «Envíos externos» llena la tarjeta también en vertical.
    - El hueco bajo el formulario es igual que el lateral.
  - Pruebas: 8/8 y 8/8.
  - Pendiente de Jarvis: por qué la Sala del iPad no muestra «Envíos externos» ni el corte.
- **v3.7 (2026-12-04, 00:15), aplicada, confirmada con las fotos de las 00:20:**
  - [Detalle](diseno/liquid-glass-v33-fusion/LEEME.md). La foto de las 00:06 muestra la Sala con el diseño nativo antiguo («Serrano IA 2.0»).
  - El módulo ahora también enmarca la Sala cuando la sirve la app nativa, igual que `renderSala`. Solo cambia `presentacion-sala.cjs`.
  - Pruebas: 8/8 y 8/8; el resultado es idéntico al de `renderSala` en Chromium.
  - Falta que Jarvis confirme por qué producción dejó de usar `renderSala` para la Sala y la foto en el iPad.
- **v3.5 (2026-12-03, 23:45; aplicada, confirmada con la foto de Jarvis de las 00:02):** ninguna pestaña muestra la barra lateral; cada una ocupa todo el ancho y vuelve con «Portada», que se añade también a la Sala. Cambian `presentacion-sala.cjs` y `liquid-glass.css`, y una línea de la prueba de Jarvis, que antes comprobaba el botón «Menú». Pruebas: 8/8 y 7/7.
- **v3.4 (2026-12-03, 23:35, aplicada; foto de las 23:32):** la Portada pasa a ser un solo cuadro a todo el ancho, sin barra lateral ni «Menú», con el título «Serrano IA» y una tarjeta nueva para «Herramientas». Cambian `presentacion-sala.cjs` y `liquid-glass.css`. Pruebas: 8/8 y 7/7.
- **v3.3.3 (2026-12-03, 23:25):** el hilo de la Sala y el de Qwen crecen hasta llevar el formulario al pie del cuadro, con tramos de 8 px de alto de ventana. Solo cambia `liquid-glass.css`. Pruebas: 8/8 y 6/6.
- **Pendiente / decisión de David:** si el prototipo HTML puede quedarse en `diseno/` (el README excluye el código de este repositorio; `herramientas/` es el precedente) o debe pasar al repositorio de la app; y si se integra.

## Plantilla

- Tarea y criterio de aceptación:
- Responsable / revisor:
- Qué se hizo y con qué alcance:
- Pruebas y resultado:
- Riesgos y cómo revertir:
- Pendiente / decisión de David:
