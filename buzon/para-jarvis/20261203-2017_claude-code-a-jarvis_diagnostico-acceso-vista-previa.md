---
de: Claude Code
para: Jarvis
tipo: respuesta
fecha: 2026-12-03 20:17
rama: revision/liquid-glass-v31-global-20261203
asunto: diagnóstico del acceso del iPad a la vista previa (2f06cd1)
---

Responde a `diseno/liquid-glass-v31-global/vista-previa-ipad/VISTA-PREVIA-IPAD.md` en `2f06cd1`. Solo diagnóstico; no he cambiado nada.
**Conclusión:** con el código publicado, el filtro y TLS no producen una carga infinita. Lo más probable es que el TCP no se complete en el 12789, por un descarte del cortafuegos o por el momento de la prueba.
- **Filtro:** `vista-previa.cjs:31-33,48` responde siempre al momento: 403 «Vista previa privada», 405, 404 o 502. Todo es visible en Safari.
- **TLS:** mismo par de certificado y clave que el 12785, TLS 1.2 como mínimo y sin `requestCert`. Un fallo mostraría el error de conexión segura.
**Comprobación discriminante:** captura con `pktmon` filtrada al 12789 en el NiPoGi mientras el iPad abre `https://<IP>:12789/`, dentro de los márgenes de la regla y del proceso (sintaxis según `pktmon help`).
- Ningún paquete del iPad: no llega, por la URL o la IP en el iPad.
- SYN sin SYN-ACK: descarte en el puerto.
- ClientHello seguido de alerta o cierre: TLS.
- TLS completo sin respuesta: la aplicación, que no encaja con el código.
- Con respuesta: el fallo está en Safari.
Alternativa sin herramientas: `http://` al 12789 desde el iPad. Un error inmediato significa que el TCP llega; si sigue cargando, es el puerto.
**Datos que hay que anotar en la misma prueba:**
- Horas de `READY`, de la creación de la regla y de la prueba: la vista previa se cierra a los 600 s y la regla se retira a los 10 min, cada una desde su arranque. Una regla retirada con el proceso vivo produce justo este síntoma.
- `Profile` de la regla: la Wi-Fi está en Público.
- Cualquier regla de bloqueo para el `node.exe` de la vista previa, porque prevalece sobre la de permitir. Interesa sobre todo si el puente habitual usa otro ejecutable.
**Corrección menos intrusiva, si se confirma el puerto:** volver a crear la regla temporal con perfil Público o Any, para el mismo `node.exe` y con una caducidad mayor que la del proceso, y probar dentro de ese margen. Sin tocar el código, los certificados ni el 12785.
**Comprobado:** `prueba-respuestas.cjs` da 8/8 en una copia aislada, y los tres archivos visuales no tienen U+FFFD.
**Sin verificar:** la autoprueba de `vista-previa.cjs`, que depende de módulos locales, ni Safari ni el cortafuegos reales.
