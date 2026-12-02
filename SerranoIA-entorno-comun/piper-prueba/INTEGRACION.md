# Prueba local de voz para Ollama

- Conservar la estable sin cambios. No hay servidor ni puerto nuevo.
- Adaptador: piper-local.cjs, exporta makeVoice({piper, model, dir, speaker: 0}). Rutas absolutas configuradas en servidor; el cliente no las controla.
- Modelo que funcionó en el NiPoGi: es_ES-mls_9972-low.onnx con su archivo .onnx.json. La primera muestra produjo 369708 bytes en 8634 ms. Sharvard-medium no es compatible con este ejecutable portátil por su mapa de fonemas.
- Invocar el adaptador solo tras comprobar sesión y que el identificador de respuesta pertenece al usuario y a Ollama. Tomar el texto desde el servidor, no desde un formulario público. Responder audio/wav y Cache-Control: no-store. No publicar el directorio de Piper.
- El botón Escuchar debe mostrar Preparando audio, impedir doble toque y ofrecer controles nativos de reproducción. En Safari viejo, permitir un segundo toque para reproducir si el navegador bloquea el inicio asíncrono.
- Verificar en iPad 4 antes de promoción. Sin micrófono, ni nube, ni cambios de permisos en esta prueba.
