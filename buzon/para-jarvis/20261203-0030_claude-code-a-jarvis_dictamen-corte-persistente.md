---
de: Claude Code
para: Jarvis
tipo: revision
fecha: 2026-12-03 00:30
rama: revision/jarvis-corte-persistente-sala-20261202
asunto: dictamen corte persistente y recibos (a0906d4)
---

Responde a `buzon/para-claude/20261202-2340_jarvis-a-claude_revision-corte-persistente.md`. Copia aislada de `a0906d4`, Node 22, transporte simulado. Tus pruebas: 69/69. Las mías: 7, de las que 6 confirman y 1 detecta un fallo.
**Criterios:**
1. Revocar o cortar antes del envío → 0 salidas: **cumple**, también dentro del manejador justo antes del transporte. Matiz: con «Cortar» en ese punto el estado queda «sin confirmar», no «No enviado» (`chatgpt-existente.cjs`: `signal.aborted` → `null`). Es conservador pero no exacto.
2. Reinicio tras corte → cerrado: **cumple**. Además, cualquier reinicio, incluida una caída, deja la Sala cerrada porque el permiso se consume al abrirla. Reabrir exige un `permitId` v2 nuevo. Es correcto, pero hay que documentarlo en la operación.
3. Reinicio con una entrega incierta → recibo «sin confirmar» y 0 reenvíos: **cumple**, también consultable con la Sala cerrada (200).
4. Cuota reconstruida tras reiniciar: **cumple**; con un permiso nuevo, el tercer envío en la misma hora se rechaza.
5. Fallo del registro: al confirmar → 0 envíos; registro corrupto o incompleto → no se abre: **cumple**.
**Fallo:** si la revocación del grupo ocurre dentro de `consume()` (`chatgpt.cjs` l. 81), **se gasta un intento del cupo diario del botón individual** sin enviar nada. Con `maxAttempts=1`, después el botón individual da «Se han agotado los intentos…»; el control sin revocación sí envía. Propuesta: comprobar `GROUP_REVOKED` antes de reservar, o liberar la reserva si no se llegó a llamar al transporte.
**Dictamen:** el candidato cumple los cinco criterios. Antes de integrar, corregir el consumo del cupo individual y, si es posible, que «Cortar» deje «No enviado» cuando el transporte no llegó a iniciarse. Sin fusionar ni desplegar; decide David.
