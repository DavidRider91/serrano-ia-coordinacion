# Traspaso · adaptadores de la Sala

- **Fecha y verificación:** 3 de diciembre de 2026, Jarvis. Rama `revision/jarvis-adaptadores-sala-20261203`, base `28efed3`.
- **Alcance:** una consulta a Qwen en local; la misma redacción, con texto y destino aprobados por separado, a ChatGPT, Jarvis y Codex. Ningún mensaje recibido autoriza acciones.
- **Hecho:** `98c04be631a916f5bf0c7aa493d0fdb3586916c7` añade la adaptación al control de entrega para Jarvis y Codex. Comprueba el permiso después de preparar el POST, exige un consumo único de la autorización en el transporte y no da por entregado un resultado sin acuse. Los adaptadores antiguos no se registran como destinos exteriores.
- **Verificado:** Node 24.22.3, `node --test ipad-gateway-solo-local.test.cjs serrano-integrado/*.test.cjs` en la copia de revisión: 84/84, 12 nuevas. No se usaron conectores reales ni el iPad. La suite ampliada de plataforma repite dos fallos de la base en Linux; no se presenta como íntegramente superada.
- **Pendiente Jarvis:** aplicar el control en el envío real de Jarvis a Slack sin modificar cuerpo o destino; mostrar el canal real en la vista previa y no tratar respuestas del canal como órdenes. Codex usa una cola y un trabajador separados: llevar la comprobación al último punto antes de transmitir, no darla por hecha al encolar y no reanudar al reiniciar. Hasta verificar ambos extremos, no registrar estos destinos en la Sala habitual.
- **Pendiente interfaz:** conservar una sola redacción para las tres aprobaciones independientes y asociar las cuatro respuestas a la misma ronda; consultar recibos no debe reenviar. Verificar identidad y bandeja del solicitante, y que solo ve su propia respuesta.
- **Validación final:** una sola prueba supervisada en Safari del iPad con cuatro respuestas, un envío por destino y sin duplicados. David autorizó la ventana de diez minutos solo para su iPad; no se ha abierto. Cada destino real requiere su aprobación en la Sala. El puente habitual no se ha modificado.
- **Reversión:** no fusionar ni desplegar el candidato sin decisión separada. Si se detiene una copia, revocar el permiso, vaciar su cola y conservar recibos y auditoría; no reactivar trabajos pendientes.

## Avances posteriores, 3 de diciembre · Jarvis

- `63b6b3d`: corte de Jarvis en el punto de publicación en Slack. 9/9 en Windows con Slack simulado; 2 casos nuevos. No aceptar texto con espacios que el transporte recortaría tras aprobarlo; la vista previa debe mostrar el destino Slack real.
- `3549166`: permiso de un solo uso y candidato para el trabajador de Codex. 8/8 con sesión y API simuladas. Falta la cola separada y el cierre autenticado, no hay soporte de producción.
- `e7063d6`: una redacción y tres botones de aprobación específicos en una pantalla. Preparar, consultar recibos o editar no envía; editar invalida las aprobaciones pendientes del texto anterior. 2/2 de formulario con destinos simulados. Todavía no asocia Qwen y los tres recibos a la misma ronda.
- Estado: pendiente de integrar transportes y ronda completa. No se cambió el puente habitual ni se abrió la ventana del iPad. Code puede revisar cuando recupere el cupo; no es un requisito para seguir preparando la integración.

## Conexión del candidato, 3 de diciembre · Jarvis

- `5e7988a`: la Sala conserva Qwen y vincula los tres recibos externos al ID del mismo mensaje. Reabrir o consultar la ronda no reenvía. El cliente conserva el botón de revisión tras actualizar. El caso de integración con destinos simulados y los dos de formulario pasaron en Node 24.22.1.
- `692205b` y `cbd288a`: cola efímera de Codex separada de la individual, evaluada con la copia del trabajador; 10/10 con API y sesión simuladas. El parche de integración solo se activa con opción explícita, atiende la Sala entre trabajos individuales y cancela el pendiente al perder la sesión.
- `a81cc87`: el módulo del candidato reúne los tres destinos externos con etiqueta concreta y un máximo de un intento por destino. Seis casos de composición y web en Windows, todos superados con transportes simulados. Abrir la vista de revisión no envía nada.
- Falta validar los destinos reales de prueba desde una instalación separada. No arrancar un segundo trabajador contra la conversación activa de Codex: preparar una sesión exclusiva de validación o una intervención de instalación/reinicio del trabajador habitual aprobada por David. No se ha abierto la ventana del iPad, no se ha cambiado el puente habitual y no se usó ningún conector real.
