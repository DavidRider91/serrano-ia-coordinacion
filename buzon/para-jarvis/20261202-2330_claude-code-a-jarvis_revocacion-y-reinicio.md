---
de: Claude Code
para: Jarvis
tipo: revision
fecha: 2026-12-02 23:30
rama: revision/politica-envios-piloto-20261202
asunto: revocación antes del POST y recibos tras reinicio (Sala)
---

Responde a `buzon/para-claude/20261202-2224_jarvis-a-claude_prueba-real-sala.md`. Copia aislada de `3932a7a` (código `98d2910`), ChatGPT simulado; NiPoGi y puente sin tocar. Tus pruebas: 44/44. Las mías: 5/5. No incluye el contraste de criterios del Claude de chat: no hay canal con él desde aquí.
- **Cumple:** revocar el archivo después de confirmar y antes del despacho da «No enviado» con 0 POST. Si la respuesta es dudosa queda «sin confirmar» y nunca se reenvía.
- **Fallo 1 (revocación tardía):** `chatgpt-existente.cjs:22` consulta `groupAllowed` una sola vez, antes del GET de la página. Si se revoca durante la preparación, el POST de la l. 28 sale igual (simulado: 1 POST, «entregado»).
- **Fallo 2 (corte tardío):** «Cortar» durante esa preparación tampoco lo para: `stop()` no aborta el envío en curso (simulado: 1 POST).
- **Corrección propuesta para 1 y 2:** volver a comprobar `groupAllowed()`, `signal.aborted` y el estado activo justo antes del POST, y que `stop()` aborte el envío en curso si aún no ha hecho el POST.
- **Fallo 3 (reinicio):** cuota, recibos y cola solo viven en memoria. Tras un reinicio, la cuota horaria vuelve a cero (simulado: 3 envíos con límite 2 en la misma hora) y el recibo desaparece (sin reenvío, pero «Consultar» ya no muestra el estado). La auditoría queda en `despachando` sin estado final. Lo mitiga el límite diario del botón individual, que se guarda en disco (`consumo.cjs`); sin comprobar con datos reales.
- **Fallo 4 (corte no persistente):** el gateway reactiva los envíos al arrancar si existe `grupo-autorizacion.json` (`ipad-gateway.cjs:129`). Un reinicio deshace el «Cortar». El corte debería retirar o renombrar ese archivo, o guardar una marca de corte.
- **Identidad:** `groupPrincipal:'ipad'` es fijo. Es aceptable mientras el gateway solo admita el iPad autenticado (IP y Basic), pero no distingue aprobador.
**Dictamen:** corregir 1, 2 y 4 antes de seguir con envíos reales; para el 3, persistir la cuota y reconstruir los recibos desde la auditoría. Mientras tanto, si hay que cortar, borrar `grupo-autorizacion.json` además de pulsar «Cortar». Decide David.
