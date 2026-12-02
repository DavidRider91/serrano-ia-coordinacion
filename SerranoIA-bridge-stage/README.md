# Serrano IA | Puente de prueba aislado

No instalado ni enlazado con la app existente. Funciona únicamente en 127.0.0.1. No expone Ollama.
Dos rutas separadas: consulta a Ollama y cola en RAM para un encargo aprobado. No reenvía el historial ni una reformulación decidida por el modelo. Capacidad de 30, caducidad lógica de una hora y se pierde al reiniciar. No es una cola persistente ni multiusuario. No se guardan credenciales en el proyecto; hay dos secretos efímeros distintos en variables de entorno. No usar estos tokens sobre HTTP fuera de loopback.

En el NiPoGi, `node --test` ejecuta el flujo aislado. Para correr manualmente en loopback: define dos tokens aleatorios distintos (SERRANO_BRIDGE_CLIENT y SERRANO_BRIDGE_WORKER), y ejecuta `node bridge.cjs`. Puerto 12785. Ollama usa su interfaz local y el modelo instalado. No integrar con el proxy de producción hasta prever una fase HTTPS de prueba, autenticación y separación entre navegador y trabajador.

## Capa externa aún no vinculada

- Jarvis: puede coordinar encargos recibidos dentro de ChatGPT y, si hay un canal autorizado y un disparador apropiado, evaluar un piloto de entrada. No hay conexión verificada desde este puente al hilo de voz.
- Work: OpenAI documenta eventos en apps conectadas, incluido Slack. Necesita un canal privado y permisos/activación verificados; no se ha configurado aquí. https://help.openai.com/en/articles/20001275-chatgpt-work-and-codex
- ChatGPT: un adaptador a la API de modelos puede responder como un servicio separado, no escribir en la conversación de ChatGPT del usuario. Requiere proyecto, clave y consumo autorizados.
- Codex: evaluar el SDK/CLI en un entorno aislado y autorizado; no usar el proyecto ni aplicar cambios automáticamente sobre una petición reenviada. No hay adaptador configurado.

Piloto real recomendado: canal privado o adaptador directo autorizado, un encargo inocuo de datos sintéticos, una ID de correlación y respuesta registrada en la misma ID. Confirmación aparte antes de enviar fuera del iPad. No se promete que cuatro sesiones participen ni que un resultado automatizado se publique o se envíe externamente.
