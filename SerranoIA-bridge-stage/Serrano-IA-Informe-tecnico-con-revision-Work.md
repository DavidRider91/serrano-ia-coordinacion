# Serrano IA | Informe técnico de avance
**Fecha:** 1 de diciembre de 2026  
**Destinatario:** revisión por un desarrollador externo. No contiene credenciales ni datos de red.

## 1. Origen y alcance
Serrano IA nació para reutilizar un iPad de 4.ª generación (2012, iOS 10.3.3, ARMv7 de 32 bits) como terminal de un equipo NiPoGi con Windows. La primera versión documentada fue una interfaz HTML de la red local que enviaba texto al servidor y mostraba respuestas de Ollama/Qwen. No hay un historial completo que permita identificar la primera línea de código, su fecha exacta o todos los cambios intermedios. Este informe reconstruye los hitos confirmados, no un registro de commits.

## 2. Arquitectura y separaciones
- **Cliente:** interfaz web en el iPad, con acceso desde la pantalla de inicio. No equivale a una aplicación nativa ARMv7 firmada.
- **NiPoGi:** servicio Node.js, pasarela HTTPS local con acceso restringido, rutas de conversación e historial, y conexión local a Ollama. Hay código para historial cifrado, búsqueda y adjuntos.
- **Codex:** flujo separado, con cola, consulta de estado y trabajador. Se verificó una ida y vuelta del piloto y la comunicación Lenovo–NiPoGi. Eso no certifica el recorrido completo en el iPad por cada ruta.
- **Jarvis:** puente privado separado. No comparte la credencial del bot OpenAI.
- **Work:** espacio privado de Slack preparado; OpenAI no aceptó el disparador pese a que Slack mostraba la app en el canal. No se guardó ni se probó la tarea.
- **Bot OpenAI:** integración independiente mediante Responses API. No equivale a acceder a las conversaciones ni a la sesión personal de ChatGPT.

## 3. Evolución de la interfaz
La portada Serrano IA 2.0 se instaló en el NiPoGi. Se alinearon los botones, se ajustó Seguimiento, y se mantuvieron «Conversaciones y Herramientas» e «Historial y Búsqueda». ChatGPT y Work tienen entradas separadas, inicialmente sin envío. La revisión inicial del código de Codex muestra que esa vista ya incluye metadatos de Apple, reglas táctiles, cabeceras de no caché, render limitado y un botón de cancelación. Eso no demuestra que estén bien aplicados en todas las pantallas, ni que cada trabajador confirme la cancelación.

## 4. Bot OpenAI: estado comprobado
Se creó un proyecto API dedicado. Una clave restringida a escritura en Responses quedó en el Administrador de credenciales de Windows. David comprobó que la sesión interactiva del NiPoGi puede leerla sin mostrarla. El adaptador pasó cuatro pruebas simuladas. El encargo de integración se envió en un chat nuevo de Codex; el hilo anterior quedó intacto. A fecha de este informe no hay una llamada real de prueba ni activación del bot en el iPad. No se hicieron recargas. El abono promocional disponible en la captura tiene vencimiento el 12 de diciembre de 2026; no se autoriza usar otro saldo.

## 5. Qué probar antes de producción
- Inventariar y analizar el JavaScript realmente servido: ES5, XMLHttpRequest, sin Promise ni fetch. Node.js puede usar sintaxis moderna; no debe llegar al Safari del iPad.
- Revisar CSS cliente completo: sin grid, gap, vh/vw ni variables; áreas táctiles de 44 x 44 px. Comprobar modo web app desde inicio, giro de pantalla y teclado.
- Mantener como máximo 40 mensajes en el DOM. Probar una sesión prolongada, pérdida de red, ocultar/restaurar la app, y garantizar una sola petición de estado a la vez. Comprobar que el autodesplazamiento no mueve a quien lee mensajes anteriores.
- Verificar estados de listo, pensando, ejecutando, completado, error y cancelación. Distinguir «cancelación solicitada» de «cancelado confirmado». Simular trabajador caído, timeout y reconexión sin duplicar envíos.
- Probar que la pasarela conserva autenticación, no caché y aislamiento entre Ollama, Jarvis, Codex y el bot OpenAI. Arrancar la copia en paralelo sin sustituir el servicio actual; definir y ensayar retorno antes de activar.
- Hacer un envío inocuo real desde el iPad y verificar la respuesta, el estado observado y que se mantiene dentro del crédito autorizado. Registrar por separado lo simulado de lo verificado en hardware.

## 6. Opinión técnica y puntos para la revisión
El diseño separa bien un navegador antiguo de la complejidad moderna y mantiene las credenciales en el servidor. El principal riesgo no es la sintaxis de Node.js, sino que llegue código o CSS incompatible al iPad, y que un trabajo quede sin estado claro tras desconexión o cancelación. La prueba que más valor aportará es una sesión prolongada en el iPad real con un mensaje normal, un error controlado, una cancelación y una reconexión. Conviene pedir al revisor que compruebe especialmente idempotencia, temporización de la cola, recuperación tras reinicio y límites de consumo del bot.

## 7. Hecho y comprobado / pendiente
| Hecho y comprobado | Pendiente |
| --- | --- |
| Primera interfaz local documentada; servicio y portada 2.0 instalados en el NiPoGi. | Verificar todas las pantallas en Safari y desde el icono del iPad físico. |
| Comunicación Lenovo–NiPoGi y un piloto Codex de ida y vuelta. | Validar recorrido final, errores, reconexión y cancelar desde el iPad. |
| Accesos de Work y ChatGPT separados; canal privado de Work preparado. | Resolver el disparador de Work; el acceso Codex Slack y el grupo multiagente no se han implementado. |
| Proyecto OpenAI, clave restringida guardada y comprobación local; cuatro pruebas simuladas del adaptador. | Integrar y verificar el bot en el iPad, con una prueba real controlada y sin agotar ni exceder el abono. |
| Requisitos de entrega escritos en el proyecto; encargo de integración enviado a Codex en un chat nuevo. | Terminar la auditoría integral y entregar los archivos completos con instrucciones de arranque y pruebas. |

## 8. Contraste con Work y Codex
- Work localizó referencias de Serrano IA 1.0 fechadas el **24 de noviembre de 2026** en el dossier de arquitectura y el perfil de acceso del iPad. Es la primera documentación localizada, no la fecha de la primera línea escrita. Un perfil preparado no acredita una instalación.
- Work separó tres evidencias que no deben confundirse: una respuesta histórica que David vio en Safari, una ida y vuelta verificada del puente y un intento posterior desde el botón que llegó al Lenovo sin identificador de turno. Para aceptar el flujo actual hay que correlacionar el trabajo, el turno y su único resultado visible.
- Work ratificó que el piloto de Slack no está activo. La prueba no se envió. Recomendó no repetir automáticamente un encargo cuyo envío haya quedado incierto y distinguir la confirmación de una cancelación de un simple abandono de la consulta del estado.
- El nuevo chat de Codex recibió la integración OpenAI y empezó a trabajar. Mientras tanto, la revisión local completó un candidato de cliente Codex con tope de 40 mensajes, polling sin solapes, pausa/recuperación y cancelación correlacionada. Se preparó una vista previa separada, con pruebas simuladas. El bot OpenAI y el iPad físico aún no están verificados en producción.

Referencias para el revisor: dossier de arquitectura de Serrano IA; perfil Web Clip del 24/11; chat «Configurar tarea Slack» (revisión de Work); [metadatos Apple para Safari](https://developer-mdn.apple.com/library/archive/documentation/AppleApplications/Reference/SafariHTMLRef/Articles/MetaTags.html); [referencia OpenAI Responses](https://developers.openai.com/api/reference/resources/responses/methods/create).
