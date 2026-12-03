---
name: traspaso
description: Registra o actualiza un traspaso de tarea en TRASPASO.md con la plantilla del proyecto y, si se pide, prepara un aviso en el buzón. Usar al cerrar una tarea o pasarla a otro agente, o cuando David pida «deja el traspaso».
disable-model-invocation: true
argument-hint: "<tarea> [para <destinatario>]"
allowed-tools: Read Grep Glob Bash(git status *) Bash(git log *) Bash(git diff *) Bash(git branch --show-current)
---

# Traspaso de tarea

Datos recibidos: $ARGUMENTS

Las escrituras no están preautorizadas: cada edición pasa por el permiso normal. Solo se escriben `TRASPASO.md` y, si procede, el aviso del buzón. Ningún otro archivo.

## Antes de escribir

1. Lee README.md, AGENTS.md, ESTADO.md, TRASPASO.md, LECCIONES.md y buzon/BUZON.md.
2. Anota la rama actual (`git branch --show-current`) y el estado (`git status`, `git log -5 --oneline`).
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

- Destinatarios válidos: solo las carpetas `buzon/para-*/` que ya existen. Si el destinatario no tiene carpeta, no la crees: pregunta a David.
- Archivo: `buzon/para-<destinatario>/AAAAMMDD-HHMM_<de>-a-<para>_<asunto>.md`, con hora peninsular española.
- Cabecera YAML: `de`, `para`, `tipo: aviso`, `fecha`, `rama` (la rama del trabajo al que se refiere) y `asunto`. Si responde a otro mensaje, cítalo por nombre.
- Cuerpo de 10 líneas como máximo, con enlace a TRASPASO.md.
- El buzón vive en `main`. Si la rama actual no es `main`, no escribas el aviso, no cambies de rama y no publiques: entrega el nombre del archivo y su contenido como borrador en la respuesta.

## Prohibido

- Escribir secretos, contraseñas, certificados, IP reales, rutas privadas, datos personales o transcripciones. Si la entrada los contiene, omítelos y avisa de que los has omitido, sin repetirlos.
- Marcar algo como aprobado o verificado sin evidencia.
- Hacer commit, push, PR o cambiar de rama sin que David lo pida en la sesión.
- Tocar acceso, infraestructura o conectores.

## Entrega

Muestra el diff de TRASPASO.md y el aviso (escrito o como borrador), y lista los campos que han quedado «Pendiente», «Sin evidencia» o «No probado».
