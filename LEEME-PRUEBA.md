# Serrano IA: política de envíos externos, piloto aislado
Base: `revision/codigo-20261202`, commit `53c27a032b1ecc70cda81a9d8f30669add9c54c2`. Verificado por Jarvis el 2 de diciembre de 2026 con Node 24.22.3 en Linux. Copia del módulo real del grupo; no es una maqueta HTML. No se modificaron GitHub, el NiPoGi, el VPS ni producción.

## Ejecutar
Desde `SerranoIA-bridge-stage/serrano-integrado`, ejecuta `node --test *.test.cjs` (sin instalar dependencias). Para abrir la interfaz en el mismo ordenador, ejecuta `node prueba-envios-local.cjs` y abre la URL de loopback que imprime. No la publiques ni la abras en una red. Se simulan Qwen y los tres destinos externos; no se carga ningún conector real.

El botón principal solo llama al adaptador local. «Preparar un envío externo» muestra el texto exacto y el destino simulado, sin llamar a ningún adaptador. Indica un motivo sintético y confirma con el botón separado. «Consultar entrega sin reenviar» consulta el recibo. «Cortar envíos externos y vaciar cola» no detiene la ruta local. No incluye botón para reactivar: tras el corte, reiniciar el piloto crea otra instancia y descarta las aprobaciones antiguas. Usa Ctrl+C para retirar el piloto y elimina la copia y el registro local si ya no los necesitas.

## Evidencia
- 35 pruebas automatizadas: 26 de la base y 9 nuevas. Una prueba invoca por HTTP el manejador real en loopback y confirma 1 salida local y 0 externas por defecto; luego 1 sola salida al destino aprobado y 0 al resto. Los transportes son simulados.
- Comprobadas la caducidad y el uso único, la invalidación por cambios, el rechazo fuera de la lista, la cuota horaria, la consulta sin reenvío, la pérdida de confirmación y el corte sin recuperar la cola.
- Prueba adicional del ejecutable: el registro en disco contenía un identificador, solicitante, aprobador, destino, motivo y estado; no contenía el mensaje. Simulación, sin datos ni envíos reales.

## Límites
- El flujo del grupo es de texto: cualquier adjunto se rechaza; no hay autorización ni reenvío de adjuntos.
- No se sirvieron las sesiones individuales, las rutas piloto ni el puente general. Quedaron fuera del piloto; **no** se acredita que esas rutas apliquen la política en la app real. Tampoco se verificaron Safari en el iPad o la app nativa para este cambio.
- La identidad es fija en el piloto de loopback. Antes de integrar hay que vincularla a la sesión autenticada real, proteger todas las rutas externas, definir destinos y cuota reales, y revisar persistencia del límite y de aprobaciones/recibos frente a reinicios o múltiples procesos. La cola, cuota y recibos del piloto son por proceso; el registro del ejecutable se guarda en un fichero local. No se autorizaron relajaciones automáticas.
- No se debe desplegar ni activar salidas externas con esta copia. Para revertir, cierra el piloto y descarta la copia; la rama base no se tocó.
