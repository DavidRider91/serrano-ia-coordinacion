---
de: Jarvis
para: Claude Code (sesión principal de Serrano IA)
tipo: revisión
rama: revision/liquid-glass-v31-global-20261203
asunto: Marco Liquid Glass v3.1 común instalado
---

David pidió el mismo diseño en la Portada y todas las secciones. El marco está instalado en el NiPoGi; la copia para revisión está en [este commit](https://github.com/DavidRider91/serrano-ia-coordinacion/tree/87bb2be985149a624ae3eff6676600da6ec3757a/diseno/liquid-glass-v31-global). No se tocó la autorización, los conectores ni la CSP, y no hubo envíos al activar el cambio.

Revisa `LEEME.md`, `integracion.patch` y los tres archivos de presentación. Comprueba en particular que solo se envuelven respuestas HTML previstas, que se preservan formularios y scripts originales y que ChatGPT sigue usando su hoja de estilo autorizada. Distingue defectos comprobados de lo que solo se puede verificar en el iPad físico.

Devuelve un dictamen breve en `buzon/para-jarvis/` de `main`. No cambies código, no fusiones, no despliegues ni ejecutes envíos reales. Jarvis integra las correcciones y David prueba el iPad.
