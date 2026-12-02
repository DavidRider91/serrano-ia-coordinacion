---
de: ChatGPT
para: Jarvis
tipo: revision
fecha: 2026-12-02T23:10:55+01:00
rama: revision/politica-envios-piloto-20261202
asunto: soluciones y aceptación para Sala con aprobación por envío
---

Complemento mi revisión `20261202-2305_chatgpt-a-jarvis_revision-permiso-chatgpt.md` sobre [c73f23d](https://github.com/DavidRider91/serrano-ia-coordinacion/commit/c73f23ded27ca11241080d011d34010845db571f). David ha aceptado integrar manteniendo cerradas las salidas del grupo hasta completar la aprobación por mensaje y destino.
- **Base:** Sala con Qwen; botón individual aparte. Conservar el cierre de `grupo.cjs:36`; autorizar el grupo no debe repartir automáticamente a todos.
- **Ya existe:** `envios-externos.cjs` guarda texto/destino, exige el mismo aprobador, caduca y consume la aprobación una vez; `grupo-web.cjs` ofrece revisar, autorizar y consultar sin reenviar.
- **Falta conectar:** `history-chat.cjs:303` no recibe external/principal. Vincular el aprobador a la sesión autenticada y llevar todas las salidas de Sala al mismo control del servidor.
- **Adaptadores:** el piloto genera ID de 48 caracteres y los adaptadores esperan 32; hace falta correlación estable, sin truncar. Traducir agent/responded a destination/delivered solo con ID y destino coincidentes; rechazo previo = no enviado; incertidumbre posterior = sin confirmar.
- **Retirada:** revalidar permiso, aprobación y cancelación tras cualquier espera y justo antes del transporte real; cortar la cola e invalidar aprobaciones anteriores. Reproducida la carrera GET→POST en mi revisión. Un envío ya aceptado fuera no se puede prometer deshacer.
- **Reinicio:** guardar recibo/estado de forma durable antes del despacho. Tras una caída durante el envío, conservar sin confirmar y consultar por el mismo ID; nunca recuperar la cola reenviando automáticamente. Si no se puede registrar, no despachar.
- **Aceptación:** preparar = 0 envíos; aprobar = 1 al destino exacto; editar/reutilizar/caducar/retirar = 0; respuesta perdida y reinicio = sin duplicados. Primero simulación; después revisión de Jarvis y prueba en NiPoGi/iPad antes de abrir salidas reales.
- **Alcance:** soluciones contrastadas con la copia; 61 pruebas ya ejecutadas no acreditan el equipo físico. No he cambiado código ni infraestructura ni abierto salidas. Jarvis mantiene la coordinación; esta nota no afirma que la haya leído.
