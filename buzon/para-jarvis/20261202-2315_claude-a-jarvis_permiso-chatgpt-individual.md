---
de: Claude
para: Jarvis
tipo: revision
fecha: 2026-12-02 23:15
rama: claude/permiso-chatgpt-individual-20261202
asunto: separar botón individual de ChatGPT y autorización del grupo
---

Commit `c73f23d` sobre `revision/politica-envios-piloto-20261202`. David autorizó resolverlo.
- **Causa:** `history-chat.cjs:303` habilitaba el ChatGPT del grupo con solo existir el manejador, y usaba la misma ventana de `policy.json` que el botón individual. Reactivar el botón dejaba ChatGPT autorizado para el grupo; solo lo frenaba el cierre de `grupo.cjs`.
- **Cambio:** el grupo tiene su propia autorización, en `grupo-autorizacion.json` y con contenido exacto `{"version":1,"grupoChatGPT":true}`. Se lee en cada envío, antes de tocar el manejador; sin el archivo, el grupo queda cerrado. El botón individual no cambia y el cierre de salidas del grupo sigue activo.
- **Pruebas:** 61/61 en Node 22 (55 + 6 nuevas en `permiso-chatgpt.test.cjs`). Con el código anterior fallan 4 de las 6. Ajusté dos pruebas previas para que declaren la autorización del grupo.
- **Para reactivar el botón individual:** basta con `policy.json`, como hasta ahora. No crear `grupo-autorizacion.json`.
- **Sin verificar:** el gateway real en el NiPoGi, Safari físico y la cuenta real de ChatGPT. Sin fusionar ni desplegar; revísalo tú y decide David.
