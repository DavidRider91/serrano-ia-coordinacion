# Sala: corte persistente y recibos
Jarvis, 2 de diciembre de 2026. Candidato aislado sobre `c5b1060`.
- El servidor vuelve a comprobar el permiso antes del POST interno y antes de invocar el transporte. No promete cancelar una petición ya entregada al transporte.
- Una habilitación queda consumida en el registro antes de abrir la Sala. El permiso anterior no reactiva tras corte, caída o reinicio; una nueva habilitación administrativa requeriría una autorización nueva, fuera de esta revisión.
- Un solo proceso por registro. Se conserva durante una hora el estado consultable (no se persiste el texto ni la respuesta), se reconstruye la cuota y no se restaura la cola. Despacho inconcluso: «Entrega sin confirmar»; cola previa sin despacho: «Cancelado».
- La página permite consultar un recibo conocido incluso con la Sala cerrada. El botón individual conserva su autorización y política propias.
- Registro ilegible, incompleto o de más de 16 MiB: envíos externos cerrados. No truncar el registro para reactivar. La pérdida total del archivo y las garantías del disco en apagones físicos no forman parte de esta prueba; revisar copia de seguridad, permisos, retención y operación antes de desplegar.
- Ejecutado con Node v24.22.3: `cd SerranoIA-bridge-stage && node --test ipad-gateway-solo-local.test.cjs serrano-integrado/*.test.cjs`. 69/69. Transporte simulado; no se usó el NiPoGi, el iPad físico ni cuentas reales.
- Reversión de este candidato: no integrarlo. No volver a una versión del puente que ignore el corte si en algún momento se llega a desplegar esta política.

## Segunda revisión: cupo del botón individual
Si la Sala se revoca después de reservar, pero antes de invocar el transporte,
devuelve exactamente esa reserva bajo el mismo bloqueo. Con un intento disponible,
la Sala hace cero salidas y el botón individual todavía puede usar su intento.
Cuando el transporte ya se invocó, no se devuelve el intento ante un fallo ambiguo.
Si se corta durante la preparación, se espera el acuse del manejador para mostrar
«No enviado», sin iniciar otra petición de envío. Resultado ampliado: 71/71
con transporte simulado en el mismo comando, sin probar cuentas ni dispositivos reales.
