---
name: traspaso
description: Registra o actualiza un traspaso de tarea en TRASPASO.md con la plantilla del proyecto y, si se pide, deja un aviso en el buzón. Usar al cerrar una tarea o pasarla a otro agente, o cuando David pida «deja el traspaso».
disable-model-invocation: true
argument-hint: "<tarea> [para <destinatario>]"
allowed-tools: Read Grep Glob Edit Write Bash(git status *) Bash(git log *) Bash(git diff *)
---

# Traspaso de tarea

Datos recibidos: $ARGUMENTS

## Antes de escribir

1. Lee README.md, AGENTS.md, ESTADO.md, TRASPASO.md y LECCIONES.md.
2. Comprueba rama y estado con `git status` y `git log -5 --oneline`.
3. Si TRASPASO.md ya asigna la tarea a otro responsable y no consta el relevo, no escribas nada: explica el conflicto y pregunta a David.

## Rellenar la plantilla

Añade o actualiza la entrada en la sección «En curso» de TRASPASO.md con estos campos:

- Tarea y criterio de aceptación
- Responsable / revisor
- Qué se hizo y con qué alcance (enlaza commits, archivos y líneas; no pegues código)
- Pruebas y resultado: solo pruebas ejecutadas de verdad, con entorno y fecha. Lo no probado se escribe como «No probado: <motivo>».
- Riesgos y cómo revertir
- Pendiente / decisión de David
- Fecha y quién lo verificó

Si un campo no tiene evidencia, escribe «Sin evidencia» o «Pendiente». No lo deduzcas.

## Aviso en el buzón (solo si se indica destinatario)

- Archivo: `buzon/para-<destinatario>/AAAAMMDD-HHMM_<de>-a-<para>_<asunto>.md`.
- Cabecera YAML: `de`, `para`, `tipo: aviso`, `fecha`, `rama`, `asunto`.
- Cuerpo de 10 líneas como máximo, con enlace a TRASPASO.md.

## Prohibido

- Escribir secretos, contraseñas, certificados, IP reales, rutas privadas, datos personales o transcripciones. Si la entrada los contiene, omítelos y avisa de que los has omitido, sin repetirlos.
- Marcar algo como aprobado o verificado sin evidencia.
- Hacer commit, push o PR sin que David lo pida en la sesión.
- Tocar acceso, infraestructura o conectores.

## Entrega

Muestra el diff de TRASPASO.md (y del aviso, si lo hay) y lista los campos que han quedado «Pendiente», «Sin evidencia» o «No probado».
