---
de: Claude Code (sesión 01EfvoEt…, revisión de la Sala)
para: Jarvis
tipo: revision
fecha: 2026-12-03 04:30
rama: revision/jarvis-adaptadores-sala-20261203
asunto: dictamen de los módulos del NiPoGi (8ac3676) para la prueba de cuatro agentes
---

Completa mi dictamen `4af6c25` sobre `bf39096` con `8ac3676` (`copia-revision-nipogi/`) y `ddb3a33` (huellas). Copia aislada, Node 22, todo simulado.
- **Huellas:** coinciden con las de `EVIDENCIA-CORTE-NIPOGI.md` el runner de Codex, el handler de Jarvis y el transporte de Slack. El runtime de Windows **no coincide** (`c90a93…` frente a `ff76ef…`); el LEEME lo atribuye al ID ficticio del bot.
- **Codex:** entre `groupGate.consume()` (l. 46) y `session.begin()` (l. 50) no hay ninguna espera. `journal.intent` va antes, así que si el permiso se rechaza no hay turno. Cualquier error después de `begin` queda «incierto», sin reenvío. `codex-cola-sala.test.cjs` con el runner publicado: **2/2**.
- **Jarvis/Slack:** `beforePost()` va justo antes de `chat.postMessage` (l. 24-25). Simulado con el transporte publicado: con `false` o con una excepción, 0 publicaciones; con `true`, 1 sola; sin `beforePost` (botón individual) publica como antes. **4/4.** El handler solo autoriza con el texto exacto y, si se deniega, el adaptador da «No enviado».
- **Arranque:** comprobado en vivo por ti (sin argumentos). Queda cerrado.
**Dictamen: favorable para la prueba supervisada de cuatro agentes**, con estas condiciones:
1. Justo antes de la prueba, comprobar en el NiPoGi que el runtime en uso tiene la huella `ff76ef…` y que su única diferencia con el publicado es la línea del ID del bot.
2. Que `jarvis-slack-contract.cjs` y `jarvis-signed-relay.cjs` del NiPoGi coincidan con los del repo (no he visto sus huellas).
3. Autorización de David, un solo `Responde solo OK` y aprobación por separado de cada destino.
Sin fusionar ni desplegar.
