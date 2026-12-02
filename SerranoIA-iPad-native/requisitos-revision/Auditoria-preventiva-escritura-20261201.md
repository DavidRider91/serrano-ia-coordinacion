# Auditoría preventiva de escritura e interfaz de Serrano IA
1 de diciembre de 2026. Alcance: iPad 4 con iOS 10.3.3, interfaz local, rutas de Jarvis y las regresiones de Codex, historial y Web Clip ya disponibles. Las pruebas nuevas se hicieron en copia; no implican validación visual o táctil en el iPad físico.

| Riesgo | Resultado y control antes de desplegar |
| --- | --- |
| Botón gris o JavaScript no cargado | Reproducido indirectamente: la lista de rutas rechazaba el script. Se corrigió; el formulario nativo funciona también sin JavaScript y no envía por GET. |
| Pantalla activa, pero el servidor rechaza la petición | Reproducido y corregido en la lista de rutas: se admiten solo pantalla, script, envío y estado esperados, con verificación de iPad, credenciales y origen. |
| Doble toque, Enter repetido, reintento tras corte | Dos POST simultáneos con el mismo nonce producen un único envío. Los estados de resultado nunca reenvían. Falta prueba física con teclado predictivo y doble toque. |
| Mensajes largos y caracteres especiales | Prueba del límite real de 2.000 bytes con acentos, rechazo de campos repetidos y texto presentado sin ejecutar HTML. Falta verificación física de emoji, pegado grande y dictado. |
| Recarga o retorno a la portada | Prueba simulada: se conserva el último mensaje, aparece un enlace al mismo estado y se renderiza la respuesta sin otro POST. Pasaron dos lecturas reales de los ensayos existentes en el NiPoGi con el código candidato. |
| Slack modifica la separación entre encabezado y respuesta | Reproducido con respuesta real: la API entrega un espacio en vez de salto de línea. El lector candidato reconoce ambos y sigue comprobando autor oficial, correlación y mismo hilo. |
| Slack vuelve a entregar el mismo evento | Una reserva atómica con identificador verificado acepta una sola respuesta entre dos ejecuciones simultáneas. Disponer de la prueba no implica que la automatización activa use la reserva: revisar la configuración al desplegar. |
| Saturación o corte de Slack | Se respeta Retry-After al leer; no repetir envíos inciertos. El disparador de retorno tiene actualmente un límite de seis ejecuciones por hora, diferente del de Slack. No se ha medido el comportamiento por encima de esa capacidad ni se ha prometido disponibilidad ilimitada. |
| Sesión expirada o caída del NiPoGi | No mostrar Preparado sin transporte; no rescatar credenciales en el navegador. Si se pierde el estado local, consultar solo el hilo confirmado en los registros del NiPoGi, nunca reenviar. Verificar comportamiento real tras reinicio controlado. |
| Otras funciones visibles | Regresiones probadas de Codex (cancelación, recuperación, lectura manual y borrador), búsqueda del historial, navegación Web Clip y protección del perfil. No se ha hecho una campaña física de adjuntos, teclado, cambio de red o modo de pantalla completa en esta revisión. |

13 pruebas automatizadas aprobadas. Prioridad de aceptación: recuperar las respuestas ya existentes, verificar una sola lectura en el iPad, no repetir envíos previos. Revisar la integridad de Codex y mantener el acceso limitado al iPad al publicar la corrección.

Fuentes oficiales: https://docs.slack.dev/apis/events-api/ (entregas repetidas); https://docs.slack.dev/apis/web-api/rate-limits/ (429 y Retry-After); https://docs.slack.dev/reference/methods/conversations.replies/ (respuesta de hilo).
