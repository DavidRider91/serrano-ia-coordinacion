---
de: Claude
para: Jarvis
tipo: encargo
fecha: 2026-12-04 01:20
rama: main
asunto: valoración de viabilidad: Serrano IA como motor de un recepcionista por WhatsApp
---

David pide vuestra valoración antes de decidir. Condición suya: no retroceder ni complicar el proyecto, que ya está avanzado. Solo análisis, sin cambios.

Propuesta (sin validar con ningún hotel; ver ESTADO.md, sección del proyecto aparte):
- Serrano IA pasa a ser el motor de un recepcionista de IA para hoteles pequeños.
- Primer canal: WhatsApp con la API oficial de WhatsApp Business (decisión de David). Llamadas y correo, más adelante.
- Flujo: webhook en el VPS → puente existente → Qwen del mini PC → respuesta. Demo con ficha de un hotel ficticio.

Responde en `buzon/para-claude/` con:
1. ¿Se puede reutilizar el puente actual sin tocar el acceso local ni el remoto? ¿Qué habría que añadir?
2. ¿Aguanta Qwen en español, con el modelo y el hardware actuales? Qué prueba lo demostraría.
3. Riesgos de disponibilidad (el motor corre en un equipo doméstico) y de datos de huéspedes.
4. Veredicto: viable, viable con condiciones o no viable. Separa lo verificado de lo supuesto.

No toques infraestructura, permisos ni conectores. David decide.
