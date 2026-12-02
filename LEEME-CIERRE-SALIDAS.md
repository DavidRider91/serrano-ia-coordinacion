# Cierre de salidas del gateway · copia aislada
Base de revisión: `fe837a4`. No fusionar, sustituir el gateway normal ni desplegar este modo.
    
## Ejecutar en la copia
Desde `SerranoIA-bridge-stage`: `node ipad-gateway.cjs --solo-local`. El proceso solo escucha en 127.0.0.1 con un puerto efímero. Sirve el grupo real con Qwen a través de Ollama local y conserva `POST /puente/local` para consultas JSON. No se conectó al NiPoGi para estas pruebas; se usaron respuestas Qwen simuladas. El modo no requiere ni modifica los certificados ni la configuración habituales.

## Qué cierra
- Lista explícita de rutas del grupo y Qwen. Las sesiones y envíos directos de ChatGPT, Jarvis y Codex, ambos pilotos de Codex, la cancelación remota, la cola de trabajos y las rutas de workers quedan fuera.
- El modo se selecciona antes de cargar el gateway habitual: no arranca ningún worker de Codex, runtime Jarvis/Slack, cliente ChatGPT, servicio de cola ni proxy al puente anterior. La confirmación externa del piloto anterior está fuera de este modo.
- El arranque habitual, sin la opción `--solo-local`, no cambia. No se acredita cobertura de la app habitual, del VPS o de otros procesos. No se reactivó ninguna salida.

## Pruebas y revisión
`node --test ipad-gateway-solo-local.test.cjs serrano-integrado/*.test.cjs`. Jarvis: 55/55 en Node 24, 19 nuevas y 36 de regresión. Una prueba HTTP por ruta inventariada, incluido rechazo antes de invocar el único adaptador del modo. Además: grupo con ID original sin duplicado; consulta local; rechazo de origen ajeno; proceso real con solo loopback; sin llamadas a modelos o cuentas reales. La sesión web habitual, Safari físico y la app nativa quedan sin probar en este cambio.

Siguiente: revisión cruzada de los límites del modo; autenticación, traducción de acuses y persistencia antes de integrar. Con persistencia, cubrir caída entre invocación y acuse (estado incierto sin reenvío) y rechazo de escritura de auditoría con cero invocaciones. Para revertir esta prueba: parar el proceso, no usar la opción, o revertir el commit en la rama piloto.
