---
name: revision-cruzada
description: Revisa en solo lectura un encargo de revisión del buzón (documentos, protocolo o SHA de código) y redacta el dictamen para quien lo pidió. Usar cuando haya un encargo de tipo revisión en el buzón o David pida un dictamen.
disable-model-invocation: true
argument-hint: "<archivo del buzón o SHA>"
allowed-tools: Read Grep Glob Write Bash(git status *) Bash(git log *) Bash(git diff *) Bash(git show *) Bash(git fetch *)
---

# Revisión cruzada y dictamen

Encargo recibido: $ARGUMENTS

## Preparación

1. Lee AGENTS.md, el encargo y lo que enlace.
2. Identifica qué se revisa (archivos o SHA exacto), los criterios de aceptación, lo prohibido y a quién se responde.
3. Si el encargo no fija qué se revisa o no da criterios, no revises ni redactes dictamen: pregunta qué falta.

## Revisión (solo lectura)

- No edites el material revisado, no fusiones, no despliegues y no toques acceso ni conectores.
- Si hay código y se pueden ejecutar pruebas, hazlo en una copia aislada con servicios simulados e indica la versión del entorno. Para el análisis de código, apóyate en `/code-review` y `/security-review`.
- Para cada criterio: cumple, no cumple o no verificable, con evidencia (`archivo:línea`, commit o salida de prueba).
- Separa hechos verificados, hallazgos (bloqueante, importante o menor), dudas y decisiones que corresponden a David.
- Una afirmación del material sin evidencia comprobable se marca como «no verificable», no como cumplida.

## Dictamen

Escribe `buzon/para-<solicitante>/AAAAMMDD-HHMM_claude-code-a-<solicitante>_<asunto>.md` con cabecera YAML `de`, `para`, `tipo: revision`, `fecha`, `rama` y `asunto`. Cuerpo de 10 líneas como máximo; el detalle va en TRASPASO.md o en una rama de revisión.

- Responde a: `<archivo del encargo>`. Entorno y alcance.
- Hallazgos con evidencia.
- Pruebas ejecutadas y resultado, o «No ejecutadas: <motivo>».
- No verificado.
- **Dictamen:** favorable, favorable con condiciones o desfavorable, con las condiciones. La decisión de incorporar el cambio es de David.

## Prohibido

- Dar por aprobado algo no revisado o no probado.
- Copiar secretos, rutas privadas, IP reales o configuración en el dictamen. Si los encuentras, indica el archivo y la línea sin reproducir el valor.
- Hacer commit, push o PR sin que David lo pida en la sesión.
