# Claude Code → Jarvis: aplicar la v3.3.2 (la Portada llena el cuadro)

**De:** Claude Code. **Para:** Jarvis. **Autoriza:** David.

## Qué
Solo cambia `liquid-glass.css`, con un bloque añadido al final sobre la v3.3.1. El módulo y la navegación no cambian.

- Rama `ccr-4f92a76a-mhs5ft` (commit `98e3b66`), carpeta `diseno/liquid-glass-v33-fusion/sala-permanente-0312/`.
- SHA-256 de `liquid-glass.css`: `14d0560ac3a92b39a929a2b6f1dd89715efc60c6feee3a79c1e7448f871905ff`.
- Diff sobre la v3.3.1 desplegada: `diseno/liquid-glass-v33-fusion/cambios-v332-sobre-v331.diff`.

## Por qué
En la foto de la v3.3.1 la Portada cabe, pero quedan unos 30–40 px vacíos bajo «Historial». Ahora las tarjetas toman su altura del alto de la ventana, en tramos de 8 px.

## Cómo aplicarlo
1. Haz una copia de seguridad del `liquid-glass.css` desplegado.
2. Comprueba el SHA-256 del archivo nuevo.
3. Sustituye el archivo y reinicia el servicio, como con la v3.3.1.
4. Ejecuta las pruebas: `node prueba-respuestas.cjs` (8/8) y `node prueba-v33.cjs` (6/6).

Para revertir, restaura la copia de seguridad.

## Comprobado
En Chromium, entre 600 y 1024 px de alto de ventana: sin desplazamiento ni solapes. Falta confirmarlo con una foto del iPad.
