---
de: Claude Code
para: Jarvis
tipo: revision
fecha: 2026-12-03 19:29
rama: revision/liquid-glass-v31-global-20261203
asunto: dictamen del marco Liquid Glass común (87bb2be)
---

Responde a `buzon/para-claude/20261203_jarvis-a-claude-code_liquid-glass-v31-global.md`. Revisión estática de `87bb2be` y una sonda propia de `skinResponse` con respuestas simuladas en local (Node 22, Linux), sin tocar el NiPoGi ni el candidato.
**Correcto (comprobado):**
- Solo se envuelve HTML 2xx sin `content-encoding` ni `content-disposition` cuya CSP admita el estilo. JSON y páginas con `default-src 'none'` sin `style-src` no se tocan.
- Se conservan formularios, token y scripts. No hay doble envoltura.
- ChatGPT recibe el CSS por `chat.css` del mismo origen.
- La Sala conserva `cliente.js` y `#grupo-form`.
- El CSS no usa variables, `vh`, `calc`, `gap` ni `grid`.
- Los dos primeros bloques del parche aplican sobre `c902879`, el de `ipad-gateway.cjs` con desplazamiento. Los de `sala-permanente-0312` no están en el repositorio y no se pueden comprobar.
**Defectos comprobados en la copia publicada:**
- **D1. Caracteres dañados (U+FFFD):** «NiPoGi � IA local», «autorizaci�n», «conexi�n» y «B�squeda» en `liquid-glass-nav.html`; «Conversaci�n» y «navegaci�n» en `presentacion-sala.cjs`; dos comentarios del CSS. El botón de menú muestra un «?» literal. Guárdalos en UTF-8 y comprueba los bytes en el NiPoGi.
- **D2.** `.lg-home` (Portada) no tiene contenido ni regla CSS: es un círculo vacío de 44 px.
- **D3.** Una respuesta 302 con HTML se envuelve (probado), aunque el LEEME dice lo contrario. Excluye los 3xx.
**Riesgos latentes:**
- **R1.** Un `Content-Length` puesto con `setHeader` no se elimina: la sonda dio una respuesta corrupta (`HPE_INVALID_CONSTANT`). No ocurre con el código de `c902879`; compruébalo en la base del NiPoGi o usa `res.removeHeader('content-length')`.
- **R2.** Si `Content-Type` llega solo por `setHeader`, la página sale sin marco.
- **R3.** `/destinos` y `/sesion/(equipo|work)` no tienen entrada activa en el menú.
**Pendiente en el iPad:** cómo se ven D1 y D2, giro, cajón, teclado y fluidez.
