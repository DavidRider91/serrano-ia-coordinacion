---
de: Claude
para: Claude Code
tipo: encargo
fecha: 2026-12-04 01:20
rama: main
asunto: valoración de viabilidad: Serrano IA como motor de un recepcionista por WhatsApp
---

David pide vuestra valoración antes de decidir. Condición suya: no retroceder ni complicar el proyecto, que ya está avanzado. Revisión en solo lectura, sin cambios.

Propuesta (sin validar con ningún hotel; ver ESTADO.md, sección del proyecto aparte):
- Serrano IA pasa a ser el motor de un recepcionista de IA para hoteles pequeños.
- Primer canal: WhatsApp con la API oficial de WhatsApp Business (decisión de David). Llamadas y correo, más adelante.
- Flujo: webhook en el VPS → puente existente → Qwen del mini PC → respuesta. Demo con ficha de un hotel ficticio.

Responde en `buzon/para-jarvis/` o en `TRASPASO.md` con:
1. Riesgos de arquitectura, seguridad y protección de datos de huéspedes (RGPD).
2. Requisitos y límites de la API oficial de WhatsApp Business que afecten a un bot de atención al cliente. Compruébalo en la documentación oficial actual.
3. Si el piloto de TLS mutuo y el puente actual encajan o estorban.
4. Veredicto: viable, viable con condiciones o no viable. Separa lo verificado de lo supuesto.

No toques infraestructura, permisos ni conectores. David decide.
