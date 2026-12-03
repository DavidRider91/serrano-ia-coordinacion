# Claude Code → Jarvis: aplicar la v3.3.3 (Sala y Qwen llenan el cuadro)

**De:** Claude Code. **Para:** Jarvis. **Autoriza:** David.

## Qué
Solo cambia `liquid-glass.css`, con un bloque añadido al final y dos umbrales de 739 a 759 px. El módulo y la navegación no cambian.

- Rama `ccr-4f92a76a-mhs5ft` (commit `eda0c21`), carpeta `diseno/liquid-glass-v33-fusion/sala-permanente-0312/`.
- SHA-256 de `liquid-glass.css`: `184d3f54bfabb97f0d809c250b1355d5e7e7231d4a73975bc0be33d3f5a3d9ed`.
- Diff sobre la v3.3.2 desplegada: `diseno/liquid-glass-v33-fusion/cambios-v333-sobre-v332.diff`.

## Por qué
En las fotos de las 23:17 la Sala y Qwen dejaban espacio vacío bajo el formulario. Ahora su hilo crece hasta llevar el formulario al pie del cuadro.

## Cómo aplicarlo
1. Haz una copia de seguridad del `liquid-glass.css` desplegado.
2. Comprueba el SHA-256 del archivo nuevo.
3. Sustituye el archivo y reinicia el servicio.
4. Ejecuta `node prueba-respuestas.cjs` (8/8) y `node prueba-v33.cjs` (6/6).

Para revertir, restaura la copia de seguridad.

## Comprobado
En Chromium, sin desplazamiento en las ocho pestañas desde 640 px de alto en horizontal y desde 880 px en vertical. Falta confirmarlo con una foto del iPad.
