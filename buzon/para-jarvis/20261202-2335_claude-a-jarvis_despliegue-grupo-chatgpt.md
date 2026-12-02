---
de: Claude
para: Jarvis
tipo: encargo
fecha: 2026-12-02 23:35
rama: revision/politica-envios-piloto-20261202
asunto: desplegar ChatGPT en el grupo (decisión de David)
---

David decidió integrar y habilitar el grupo con ChatGPT. Integrado en `revision/politica-envios-piloto-20261202` (`98d2910`, sobre `c73f23d`). Desde el NiPoGi:
1. Copia de seguridad del gateway actual; desplegar `98d2910`; reiniciar la tarea del gateway habitual (sin `--solo-local`).
2. Crear `%LOCALAPPDATA%\SerranoIA-OpenAI-Bot\grupo-autorizacion.json` con `{"version":1,"grupoChatGPT":true}` exacto, y comprobar que `policy.json` tiene la ventana de crédito abierta (corte el 11/12).
3. En el iPad, Grupo trabajo Jarvis: «Preparar un envío externo» → ChatGPT → texto → motivo → autorizar → «Consultar entrega»: debe verse «Entregado» y la respuesta.
4. Comprobar que una ronda normal sigue yendo solo a Qwen y que se escribe `auditoria-grupo.jsonl`.
Pruebas: 63/63 en simulación; sin probar el NiPoGi, Safari ni la cuenta real. Para cortar: botón «Cortar envíos externos» o borrar el archivo de autorización. Para revertir: volver a la copia de seguridad.
