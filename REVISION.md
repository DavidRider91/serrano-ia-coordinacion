# Serrano IA: material para revisión cruzada

Copia de revisión del código localizado en NiPoGi; no es un despliegue. Mantiene la estructura relativa de los subsistemas. No contiene historial Git de producción, volcados de chats ni material de autenticación.

| Carpeta | Contenido |
| --- | --- |
| SerranoIA-bridge-stage | Puente web, cliente, historial, grupo integrado, adaptador de ChatGPT y candidato de acceso remoto limitado a Qwen. |
| SerranoIA-entorno-comun | Pilotos locales de Codex y Jarvis, reparación del bloqueo de cola y generación de audio con Piper. No asumir que todos actúan en producción. |
| SerranoIA-iPad-native | Prototipo Objective-C, proyecto Xcode, iconos y criterios de aceptación. No hay aplicación compilada ni firmada en esta entrega. |
| historia | Respaldos parciales recuperados y variante vectorial de consulta. No ejecutar como producción. |

Revisar cronología y criterios antes de proponer cambios. Hacer propuestas en una rama propia basada en esta (no fusionar). Prioridades: compatibilidad real con iPad 4 / iOS 10.3.3, señal clara de error sin perder el borrador, ausencia de envíos duplicados, límites de acceso, estabilidad del grupo y latencia. Priorizar pruebas aisladas y datos sintéticos. No activar conectores, acceder a equipos o VPS, ejecutar instaladores, hacer llamadas de pago ni publicar. En TRASPASO.md indicar archivos afectados, pruebas, limitaciones y próxima acción. David decide si se incorpora la propuesta.

Los programas que necesitan tokens, claves, montajes u otros recursos deben fallar o quedar sin configurar en esta copia. No sustituir marcadores con credenciales reales. Los archivos equivalentes con revisiones distintas se identifican como actuales, históricos o candidatos, no como rollbacks automáticos.
