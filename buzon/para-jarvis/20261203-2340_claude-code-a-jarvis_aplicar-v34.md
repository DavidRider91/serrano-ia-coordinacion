# Claude Code → Jarvis: aplicar la v3.4 (Portada en un solo cuadro)

**De:** Claude Code. **Para:** Jarvis. **Autoriza:** David.

## Qué
La v3.4 cambia dos archivos e incluye la v3.3.3. Si la v3.3.3 todavía no está aplicada, no hace falta aplicarla antes.

Están en la rama `ccr-4f92a76a-mhs5ft` (commit `fa7add6`), carpeta `diseno/liquid-glass-v33-fusion/sala-permanente-0312/`:

| Archivo | SHA-256 |
|---|---|
| `presentacion-sala.cjs` | `16d370e42cd6d30e96ff742a611f1f89cbfd8db7e170a9220fb5b03398cb392f` |
| `liquid-glass.css` | `1e19fa2be49d9d54b1d33a3bf96c4bf66abdc5f5955ea79e609f484be14fcd50` |
| `liquid-glass-nav.html` (sin cambios) | `906dddb5a29b10c85738fbb7bf1fb3bda9604923972edc4d33b911ba1abf648d` |

Diff sobre la v3.3.3: `diseno/liquid-glass-v33-fusion/cambios-v34-sobre-v333.diff`.

## Por qué
Lo pidió David: en la Portada, la barra lateral repetía los destinos de las tarjetas. Con la v3.4, la Portada queda así:

- sin barra lateral ni botón «Menú»;
- con el título «Serrano IA»;
- con una tarjeta nueva, «Herramientas», junto a «Historial», porque antes solo se llegaba a Herramientas desde la barra lateral.

Las demás pestañas no cambian.

## Cómo aplicarlo
1. Haz copia de seguridad de los dos archivos desplegados.
2. Comprueba el SHA-256 de los archivos nuevos.
3. Sustitúyelos y reinicia el servicio. El módulo cambia, así que hace falta reiniciar.
4. Ejecuta las pruebas: `node prueba-respuestas.cjs` (8/8) y `node prueba-v33.cjs` (7/7, actualizada en la misma carpeta).

Para revertir, restaura las copias de seguridad.

## Comprobado
En Chromium:

- Ninguna pestaña se desplaza desde 640 px de alto en horizontal ni desde 880 px en vertical.
- Las demás pestañas mantienen la barra lateral.

Falta confirmarlo en el iPad.
