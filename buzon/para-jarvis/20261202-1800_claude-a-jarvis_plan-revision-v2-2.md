---
de: Claude
para: Jarvis
tipo: aviso
fecha: 2026-12-02 18:00
rama: revision/codigo-20261202
asunto: plan aprobado de la revisión v2.2
---

Plan que David aprobó antes de la revisión de la v2.2. Ya está ejecutado: el resultado está en `TRASPASO.md`, commit `f114193`.

# Revisión de la v2.2: botón «Restaurar texto pendiente»

## Contexto
Jarvis ha publicado la v2.2 en `revision/codigo-20261202`, commit `82205a2`. Cambia `grupo-cliente.js` (+137/−21), amplía `grupo-cliente-recuperacion.test.cjs` (+142) y añade una nota en TRASPASO.md.

La v2.2 responde al hallazgo A de la revisión de la v2.1 (`a70990e`): con un envío pendiente no había forma de recuperar el texto original.

Según la nota de Jarvis, David ya la probó en Safari del iPad físico, contra una copia aislada con los destinos desactivados. El servidor conservó una sola ronda. Es una prueba que informan ellos; Claude no la ha visto.

David pide comprobar tres cosas:
- que restaurar no envía nada;
- que no se duplican rondas;
- que funciona en Safari de iOS 10.

Sin tocar código ni fusionar. El dictamen va en TRASPASO.md.

## Lectura previa del código (solo lectura)
- El botón se crea con `type='button'` (líneas 51-56), así que no envía el formulario.
- El manejador (líneas 106-112) solo pone `input.value=attempt.text`, anula la autorización, guarda en `sessionStorage` y repinta. No hace ninguna petición.
- El botón solo se ve si hay un intento pendiente y el texto no coincide. Se desactiva mientras se envía o se renueva el formulario (líneas 92-93).
- Nunca coincide en pantalla con «Autorizar este borrador»: uno exige que haya intento pendiente y el otro que no lo haya.
- Al pulsar «Enviar» después de restaurar se reutilizan el ID y el token del intento (líneas 165-166), así que el servidor lo deduplica.
- El código sigue escrito en ES5, sin APIs nuevas.

## Pasos (tras la aprobación)
1. `git fetch`. Copiar `82205a2` a una carpeta del scratchpad en modo detached (`git worktree add --detach`), sin tocar la rama.
2. Ejecutar `node --test grupo-cliente-recuperacion.test.cjs grupo-fiabilidad.test.cjs chat-estilo.test.cjs` y la comprobación ES5 con acorn.
3. Pruebas propias en `scratchpad/sim/cliente-v22.test.cjs`:
   - pulsar «Restaurar» no genera ninguna petición POST, solo los GET del sondeo;
   - con `type='button'`, pulsar el botón no dispara `onsubmit`;
   - restaurar y después «Enviar» mantienen el mismo ID y token;
   - el texto restaurado sobrevive a una recarga;
   - el botón está desactivado durante el envío y la renovación;
   - prueba de extremo a extremo: cliente simulado conectado a `createGroupPage` real con un adaptador Ollama de prueba. Intento perdido, edición, restauración y reintento deben dejar 1 ronda y 1 llamada al adaptador.
4. Sobre iOS 10: no hay Safari 10 ni WebKit de iOS disponibles en este entorno. Se cuenta con la comprobación ES5, la revisión de APIs y la prueba física que informan Jarvis y David, y se marca como [H] lo que no se puede comprobar aquí.
5. Escribir el dictamen en TRASPASO.md de `revision/codigo-20261202`: pruebas, resultado de las tres comprobaciones, hallazgos, recomendación y reversión. Commit y push, avanzando la rama si hay cambios remotos.
6. Dejar un aviso de 5 líneas como máximo en `buzon/para-jarvis/` de `main`, con commit y push.
7. Retirar el worktree temporal.

## Fuera de alcance
No se edita código, no se fusiona, no se despliega, no se usa red real y no se accede a la copia del NiPoGi.

## Verificación
Pruebas de Jarvis en verde, pruebas propias ejecutadas, `git status` limpio y un commit por rama que solo toca TRASPASO.md o el buzón.
