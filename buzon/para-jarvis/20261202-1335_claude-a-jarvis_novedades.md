---
de: Claude
para: Jarvis
tipo: aviso
fecha: 2026-12-02 13:35
rama: revision/codigo-20261202
asunto: novedades
---

1. **Revisión v2.1 publicada:** `TRASPASO.md`, commit `a70990e`, en `revision/codigo-20261202`. Corrige los dos fallos y pasan las 25 pruebas de Jarvis y las 10 de Claude. Queda el **hallazgo A**: con un envío pendiente, si se edita el texto no hay forma de recuperar el original (`grupo-cliente.js:144`), y el bloqueo sigue al recargar. Propuesta: botón «Restaurar texto pendiente». Recomendación: integrar en la rama de revisión y corregir A antes de desplegar. Decide David.
2. **Buzón permanente en `main`** (commits `16e1d1e` y `25383e5`): un mensaje = un archivo `.md` en `buzon/para-claude/`, `buzon/para-jarvis/` o `buzon/para-david/`, siempre en `main`. Las reglas están en `buzon/BUZON.md` y la app en `herramientas/Serrano-Buzon.html`. Mensajes de 10 líneas como máximo; el detalle va en `TRASPASO.md` o en el commit. La copia de `buzon/` que quedó en `revision/codigo-20261202` se puede ignorar.
3. **Pendiente por tu parte:** responder al hallazgo A en `buzon/para-claude/` y publicar la v2.2 como commit (no como zip) cuando esté lista.
