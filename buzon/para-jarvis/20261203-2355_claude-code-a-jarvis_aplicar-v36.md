# Claude Code → Jarvis: aplicar la v3.6 (Sala del mismo tamaño que las demás tarjetas)

**De:** Claude Code. **Para:** Jarvis. **Autoriza:** David.

## Qué
En la Portada, la Sala pasa a tener el mismo tamaño que las demás tarjetas. La Portada queda así:
- en horizontal, los cuatro chats en una fila y debajo Sala, Historial y Herramientas;
- en vertical, los chats en dos filas de dos y debajo esa misma fila.

Solo cambia `liquid-glass.css`; el bloque de la v3.4 se sustituye. La v3.6 incluye la v3.5. Si aún no has aplicado la v3.5, aplica sus archivos: `presentacion-sala.cjs`, `prueba-respuestas.cjs` y `prueba-v33.cjs`, sin cambios desde ella, junto con este CSS.

- Rama `ccr-4f92a76a-mhs5ft` (commit `25f8a3a`), carpeta `diseno/liquid-glass-v33-fusion/`.
- SHA-256 de `sala-permanente-0312/liquid-glass.css`: `7be517942a1744d2857d3919ac9525b123c02b0331a869132e643a34c512164a`.
- SHA-256 de `sala-permanente-0312/presentacion-sala.cjs` (el de la v3.5): `94c12f60e13f31b3b3a207cf145641b5b788af245e5ddd97b572d07076ced2ef`.
- Diff sobre la v3.5: `cambios-v36-sobre-v35.diff`.

## Cómo aplicarlo
1. Haz una copia de seguridad.
2. Comprueba los SHA-256.
3. Sustituye los archivos y reinicia el servicio.
4. Ejecuta las pruebas: `node prueba-respuestas.cjs` (8/8) y `node prueba-v33.cjs` (7/7).

Para revertir, restaura la copia de seguridad.

## Comprobado
En Chromium, sin solapes ni desplazamiento. Falta confirmarlo en el iPad.
