---
name: revision-cruzada
description: Revisa en solo lectura un encargo de revisión del buzón (documentos, protocolo o SHA de código) y redacta el dictamen para quien lo pidió. Usar cuando haya un encargo de tipo revisión en el buzón o David pida un dictamen.
disable-model-invocation: true
argument-hint: "<archivo del buzón o SHA>"
allowed-tools: Read Grep Glob Bash(git status *) Bash(git log *) Bash(git diff *) Bash(git show *) Bash(git cat-file -t *) Bash(git branch --show-current)
---

# Revisión cruzada y dictamen

Encargo recibido: $ARGUMENTS

Las escrituras no están preautorizadas: cada una pasa por el permiso normal. El único archivo que se escribe es el dictamen del buzón.

## Preparación

1. Lee README.md, AGENTS.md, ESTADO.md, TRASPASO.md, LECCIONES.md, buzon/BUZON.md, el encargo y lo que enlace.
2. Identifica qué se revisa (archivos o SHA exacto), los criterios de aceptación, lo prohibido y a quién se responde (campo `de` del encargo).
3. Si el encargo no fija qué se revisa o no da criterios, no revises ni redactes dictamen: pregunta qué falta.
4. Si el SHA o la rama no están en el repositorio local (`git cat-file -t <sha>` no devuelve `commit`), no los descargues: deja la revisión pendiente e indica qué hay que traer.

## Revisión (solo lectura)

- No edites el material revisado, no fusiones, no despliegues y no toques acceso ni conectores.
- Si hay código y se pueden ejecutar pruebas, hazlo en una copia aislada con servicios simulados e indica la versión del entorno. Para el análisis de código, apóyate en `/code-review` y `/security-review`.
- Para cada criterio: cumple, no cumple o no verificable, con evidencia (`archivo:línea`, commit o salida de prueba).
- Separa hechos verificados, hallazgos (bloqueante, importante o menor), dudas y decisiones que corresponden a David.
- Una afirmación del material sin evidencia comprobable se marca como «no verificable», no como cumplida.

## Dictamen

- Destinatario: solo una carpeta `buzon/para-*/` que ya exista. Si el solicitante no tiene carpeta, no la crees: entrega el dictamen como borrador y pregunta a David.
- Archivo: `buzon/para-<solicitante>/AAAAMMDD-HHMM_claude-code-a-<solicitante>_<asunto>.md`, con hora peninsular española.
- Cabecera YAML: `de`, `para`, `tipo: revision`, `fecha`, `rama` (la rama revisada) y `asunto`, el mismo del encargo.
- El buzón vive en `main`. Si la rama actual no es `main`, no escribas el archivo, no cambies de rama y no publiques: entrega el nombre y el contenido como borrador en la respuesta.
- Cuerpo de 10 líneas como máximo; el detalle va en TRASPASO.md o en una rama de revisión:
  - Responde a: `<archivo del encargo>`. Entorno y alcance, con el SHA revisado.
  - Hallazgos con evidencia.
  - Pruebas ejecutadas y resultado, o «No ejecutadas: <motivo>».
  - No verificado.
  - **Dictamen:** favorable, favorable con condiciones o desfavorable, con las condiciones. La decisión de incorporar el cambio es de David.

## Prohibido

- Escribir cualquier archivo distinto del dictamen.
- Dar por aprobado algo no revisado o no probado.
- Copiar secretos, rutas privadas, IP reales o configuración en el dictamen. Si los encuentras, indica el archivo y la línea sin reproducir el valor.
- Hacer commit, push, fetch, PR o cambiar de rama sin que David lo pida en la sesión.
