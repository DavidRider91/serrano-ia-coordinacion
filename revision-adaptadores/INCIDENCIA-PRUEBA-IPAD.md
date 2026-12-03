# Corrección del rechazo silencioso en la prueba de la Sala

En la prueba física Safari abrió la copia y el servidor registró las tres aprobaciones. ChatGPT, Jarvis y Codex acabaron en `no_enviado` antes de vencer la ventana. El registro no guarda el texto; la causa concreta de aquel intento no puede reconstruirse con esos datos.

Se reprodujo con el código anterior: si el texto difiere del previsto, se crean las aprobaciones pero los tres destinos quedan en `no_enviado` sin invocar transportes. El parche precarga la frase de prueba y deniega una vista previa incompatible con una explicación; conserva la comprobación exacta justo antes de transmitir y la aprobación individual. La precarga no envía nada.

Pruebas offline: `node --test SerranoIA-bridge-stage/serrano-integrado/sala-texto-prueba.test.cjs`. Para reproducir además la versión anterior, apunta `SALA_BASELINE` al directorio `SerranoIA-bridge-stage/serrano-integrado` de una copia de `74512bb`. Todos los transportes son simulados. Sin fusión, despliegue, reapertura ni prueba real nueva.
