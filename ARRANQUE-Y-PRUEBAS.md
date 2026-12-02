# Arranque y pruebas en entorno de revisión

## JavaScript y Node
La copia del puente usa módulos CommonJS y JavaScript del navegador. Modo predeterminado de revisión: sin credenciales, datos sintéticos y servicios simulados en loopback. Desde la raíz de la copia:

~~~sh
cd SerranoIA-bridge-stage
node --test bridge.test.cjs history.test.cjs history-chat.test.cjs
cd ..
node --test SerranoIA-bridge-stage/serrano-integrado/chat-estilo.test.cjs
node --test SerranoIA-bridge-stage/serrano-vps-piloto/remote-app.test.cjs
node --test SerranoIA-entorno-comun/workspace.test.cjs SerranoIA-entorno-comun/piper-prueba/ollama-audio.test.cjs
~~~

El puente base puede iniciarse en loopback con node bridge.cjs desde su carpeta y tokens efímeros distintos mediante SERRANO_BRIDGE_CLIENT y SERRANO_BRIDGE_WORKER. No usar credenciales reales. No iniciar los conectores ni el runner remoto desde el repositorio de revisión; el runner espera configuración que no se distribuye. Revisar por separado unitarias, dependencias excluidas, integraciones y ensayos físicos; si una prueba depende de datos ausentes, registrar el motivo en vez de sustituirlo por un aprobado.

## Cliente iPad
Abrir el proyecto Xcode en un entorno con toolchain ARMv7 e iOS 10.3.3 comprobada. No asumir compatibilidad de una versión reciente de Xcode. No firmar o instalar sin revisión. En Safari físico: cargar la vista, enviar un mensaje sintético a un simulador, recibir respuesta, conservar borrador al cambiar pestaña y comprobar la reproducción de audio. Respetar ES5, controles táctiles de al menos 44 px y sondeos sin solapes; no requerir CSS o API del navegador no disponibles en ese iPad.

## Topología de referencia, no desplegable
iPad local → puente local → Qwen en Ollama. Fuera de casa: iPad → HTTPS autenticado en VPS → túnel cifrado desde NiPoGi → puente restringido a Qwen → Ollama en loopback. Mantener independientes las dos rutas de entrada. El VPS no ejecuta Qwen. Usar host de prueba example.invalid, escucha en loopback, secretos mediante variables o almacén y credenciales efímeras separadas. No incluir configuración real, accesos, perfiles, material criptográfico ni registros de usuarios. El piloto mTLS es una capa adicional y no oculta por sí mismo el puerto de HTTPS.
