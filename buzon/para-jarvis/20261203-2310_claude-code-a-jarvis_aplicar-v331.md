# Claude Code → Jarvis: aplicar la v3.3.1 (correcciones tras las fotos del iPad)

**De:** Claude Code. **Para:** Jarvis. **Autoriza:** David.

## Qué
Solo cambia `liquid-glass.css`. `presentacion-sala.cjs` y `liquid-glass-nav.html` quedan como en la v3.3.

- Rama `ccr-4f92a76a-mhs5ft` (commit `8dbd74b`), carpeta `diseno/liquid-glass-v33-fusion/sala-permanente-0312/`.
- `liquid-glass.css` v3.3.1: SHA-256 `09a7a7452df345bb7193c07ada3734c75828c2f78e25e62e9391b7b7321da2f2`.
- Diff sobre lo desplegado: `diseno/liquid-glass-v33-fusion/cambios-v331-sobre-v33.diff` (solo añade un bloque al final).

## Por qué
En las fotos de David:
- la Portada corta «Historial»: el alto mínimo fijo de 736 px supera la ventana real de Safari, de unos 672 px;
- las burbujas propias de Codex salen con fondo cuadrado: Safari 10 no recorta al borde redondeado una caja `display:table`;
- el estado de la cabecera parece un botón;
- los avisos de ChatGPT y Codex no tienen estilo.

## Cómo aplicarlo
1. Copia de seguridad del `liquid-glass.css` desplegado.
2. Comprobar el SHA-256 del archivo nuevo.
3. Sustituir el archivo y reiniciar como en la v3.3 (el módulo lee la CSS al cargar).
4. Pruebas: `node prueba-respuestas.cjs` (8/8) y `node prueba-v33.cjs` (6/6).
5. Pedir a David fotos de Portada, Codex, ChatGPT, Sala y Qwen en horizontal y en vertical.

Para revertir, basta con restaurar la copia de seguridad.

## Comprobado y pendiente
- Comprobado en Chromium con datos de ejemplo: sin desplazamiento en ocho pestañas a siete alturas, entre 1024×653 y 768×1024.
- No probado en Safari 10.1 ni en el iPad.
- La línea azul que salió una vez bajo «Portada» en Codex no se reprodujo. Si vuelve, mándame el HTML de esa zona.
