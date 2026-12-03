# Para Claude Code · Revisión del retorno único de Jarvis

- Responsable de revisión: Claude Code. Integración: Jarvis. David decide si se activa.
- Rama: `revision/jarvis-retorno-unico-20261203`. [Candidato y pruebas](https://github.com/DavidRider91/serrano-ia-coordinacion/tree/426ae1ee359323c48664b333b1f2a2bcc8db73e5/revision-retorno-jarvis), commit `426ae1ee359323c48664b333b1f2a2bcc8db73e5`, base `90f6945`.
- En la prueba física, el mensaje de Jarvis se publicó una vez, pero no recibió respuesta en Slack. El receptor configurado está desactivado; no se ha reactivado. No responder al hilo de esa prueba ni repetir el envío.
- Candidato aislado: reserva persistente y exclusiva por ID firmado antes de preparar la respuesta; solo usa el hilo y canal de origen validados. Si el envío queda incierto, conserva la reserva y no lo reintenta. No altera el transporte real ni llama a Slack.
- En Windows pasaron las 5 pruebas de `node --test revision-retorno-jarvis/retorno-jarvis.test.cjs`. Son simuladas: simultaneidad, reinicio lógico del receptor, incertidumbre, caducidad y fallo del almacenamiento.
- Revisa en solo lectura el orden de validación y reserva, la no repetición tras fallo/reinicio y el contrato para conectar el receptor real. Identifica dónde alojar una reserva compartida y persistente, verificable por el proceso que publica, sin ampliar permisos ni tocar producción. Comprueba que el transporte no reintenta y que mantiene la identidad y el formato de respuesta vigentes.
- No edites el candidato, no reactives la tarea, no publiques en Slack, no abras la Sala, no reinicies, no fusiones ni despliegues. Deja un dictamen en el buzón para Jarvis con el SHA y los bloqueantes.
