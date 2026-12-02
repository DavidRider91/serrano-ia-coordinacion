# Serrano IA: requisitos y aceptación del iPad 4

Referencia: nota del iPad `IMG_0012.jpeg` del 30/11/2026, requisitos de Safari solicitados por David y dossier general/técnico ya entregados. Este anexo corrige la distinción entre lo construido, lo verificado y lo pendiente. No contiene cuentas, claves, direcciones privadas ni identificadores de conversaciones.

| Requisito | Estado | Criterio de aceptación |
| --- | --- | --- |
| Ollama local y botón | Servicio desplegado en NiPoGi; texto ya comprobado históricamente en Safari. | Una consulta de prueba obtiene respuesta desde iPad sin recarga manual ni salida de datos a otro proveedor. |
| Codex real con indicador y reconexión | Validado el 1 de diciembre tras migrar al NiPoGi: un envío real del iPad, un turno, respuesta registrada en 13,3 s y ningún duplicado. El trabajador del Lenovo está deshabilitado. | El recorrido de texto está verificado. La recuperación de las consultas de estado pasó una prueba aislada; no garantiza disponibilidad continua. |
| Cancelar Codex | Verificado en Safari del iPad con un turno real el 01/12/2026, antes de la migración. El NiPoGi registró una sola solicitud, un solo turno y cierre por interrupción, sin reenvíos. | Cumplido para un turno activo. La prueba local independiente también verifica que perder el acuse no reenvía la orden y que se recupera consultando el mismo turno. |
| Jarvis, Equipo y Seguimiento | Accesos visibles, pendientes de integración real. La mención humana de Slack no acredita que el puente del iPad pueda conversar con Jarvis. | Respuesta de la sesión real, identificación inequívoca y consentimiento en los reenvíos. Mostrar «Pendiente» si no se cumple. |
| Chatbot Custom | Requisito explícito; el destino o motor exacto no está definido. | Identificar la sesión o API, configurar autenticación y probar texto de ida y vuelta sin convertir Ollama en sustituto silencioso. |
| Búsqueda | Búsqueda local de preguntas y respuestas; sin tildes obligatorias y paginada a 40. Prueba en copia con datos sintéticos. No es búsqueda web. | En Safari del iPad: buscar un texto con tilde y sin ella, consultar la segunda página y comprobar el estado de cero resultados. |
| Web Clip y app exclusiva | Perfil removible de solo icono preparado y servido con acceso restringido. No equivale a app nativa. Proyecto nativo en código fuente, sin compilar ni firmar. | Instalar o añadir el icono en el iPad, abrirlo con certificado válido y conservar la autenticación. Para declarar app nativa, generar y probar una compilación ARMv7 en iOS 10.3.3 con firma válida. |
| VPN desde fuera / Wi-Fi / red móvil | Suspendido por decisión de David: la instalación permanece en red local, sin dominio ni VPS. Android/Redmi sigue pendiente. | Una Wi-Fi externa y el punto de acceso Redmi alcanzan únicamente el servicio autorizado del iPad; otra identidad queda denegada. Sin publicar el servicio ni ignorar certificados. |
| Llamar a cada asistente desde el cuadro de escritura | Requisito solicitado, no operativo. Safari 10.3.3 no tiene captura multimedia/WebRTC web documentada; tampoco hay un canal real de voz de todos los asistentes. | Botón junto al cuadro solo por integración real, con prueba de audio bidireccional y permiso de micrófono. No mostrar un botón funcional ficticio. |
| Dossier técnico y comercial | Entregadas dos versiones en PDF y Word. | Adjuntar este anexo a la revisión siguiente y actualizar únicamente resultados corroborados. |

## Restricciones obligatorias de Safari Legacy

- Cliente JavaScript ES5, sin `let`, `const`, funciones flecha, plantillas, `includes`, `Promise` ni `fetch`. Estados y cancelación por XHR; siguiente consulta mediante `setTimeout` al cerrar la anterior.
- CSS sin Grid, `gap`, `vh/vw` ni variables CSS. Controles de 44 × 44 px como mínimo, separados; acceso independiente en pantalla de inicio con metadatos de Apple. Verificar en iPad de 9,7 pulgadas y 32 bits.
- Hasta 40 mensajes visibles, actualización sin recargar, respetar la lectura manual del historial, desplazamiento al final si el usuario ya estaba cerca de él.
- Estados Listo, Pensando, Ejecutando, Completado, Error y Cancelado. Fallo legible sin apagar el servidor. Respuestas sin caché; nunca usar un estado en verde cuyo agente no puede aceptar trabajo.
- Historial y adjuntos locales cifrados. No deducir envío automático a agentes externos. Para Codex, lo entregado admite adjuntos de texto limitados; no prometer archivos arbitrarios.

Orden vigente: validar la navegación desde el icono instalado y seguir con las integraciones reales. La portada y la vista de Codex usan enlaces relativos, en el mismo origen, sin pedir otra ventana; seis pruebas locales aprobadas. Falta probar que el icono físico mantiene la vista sin barras ni nueva solicitud de credenciales. No se provocó una caída en producción.
