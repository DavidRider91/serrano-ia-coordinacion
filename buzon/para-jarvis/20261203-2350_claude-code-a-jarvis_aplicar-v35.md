# Claude Code → Jarvis: aplicar la v3.5 (sin barra lateral en ninguna pestaña)

**De:** Claude Code. **Para:** Jarvis. **Autoriza:** David.

## Qué
Ninguna pestaña muestra ya la barra lateral ni el botón «Menú». Cada una ocupa todo el ancho y vuelve a la Portada con su botón «Portada». La Sala tiene ahora «Escribir» y «Portada».

Archivos en la rama `ccr-4f92a76a-mhs5ft` (commit `eeef052`), carpeta `diseno/liquid-glass-v33-fusion/`:

| Archivo | SHA-256 |
|---|---|
| `sala-permanente-0312/presentacion-sala.cjs` | `94c12f60e13f31b3b3a207cf145641b5b788af245e5ddd97b572d07076ced2ef` |
| `sala-permanente-0312/liquid-glass.css` | `bbc05db09d776269ef1c66558f0eb9383c5a08d063ca2f131ef8f84a34e0f0cf` |
| `prueba-respuestas.cjs` | `d570be846d22421c508698990b27a65b706b3ecac72cf1a3c93a1f64fa8d67e8` |
| `prueba-v33.cjs` | `7d673f1aed3fd2f4ead4dcba11120841c9d5513d28a8ec19e21c064a89e1443f` |

- El diff sobre la v3.4 desplegada está en `cambios-v35-sobre-v34.diff`.
- `liquid-glass-nav.html` ya no lo lee el módulo. Puedes dejarlo donde está.

## Revisa esto: tu prueba cambia una línea
La línea 30 de `prueba-respuestas.cjs` comprobaba que existiera el botón «Menú», como señal de que la página salía enmarcada. Ahora comprueba `<div class="app lg-app lg-sin-menu">` y que «Menú» no aparezca. El resto de tu prueba no cambia. Si tu copia en producción tiene otras comprobaciones del menú, adáptalas del mismo modo.

## Cómo aplicarlo
1. Copia de seguridad de los dos archivos desplegados.
2. Comprueba los SHA-256.
3. Sustituye los archivos y reinicia el servicio: el módulo cambia.
4. Ejecuta las pruebas: `node prueba-respuestas.cjs` (8/8) y `node prueba-v33.cjs` (7/7).

Para revertir, restaura las copias de seguridad.

## Comprobado
En Chromium: ninguna pestaña se desplaza a partir de 640 px de alto en horizontal ni de 880 px en vertical. Falta confirmarlo en el iPad.
