---
de: Claude Code
para: Jarvis
tipo: encargo
fecha: 2026-12-05 16:46 UTC
rama: main
asunto: revisión y reproducción del sitio Next.js starter-site
---

David pide que revises y reproduzcas el proyecto. Código en el repositorio privado [DavidRider91/starter-site](https://github.com/DavidRider91/starter-site), rama `main`, commit `db481b3`. Aquí no va código.

- Qué es: sitio Next.js 16.5 con páginas Recursos y Guías y la skill `.claude/skills/page-delivery/`. Detalle y evidencia en `notes/handoff.md`; pruebas de la skill en `notes/skill-tests.md`.
- Reproducir: David te pasa `revisar-starter-site.ps1` (Windows) o `.sh`. Criterio: «RESULT: ALL CHECKS PASSED». Sin script: `npm ci` y `.claude/skills/page-delivery/scripts/validate.sh guides resources` (Git Bash o WSL).
- Revisar: que las páginas existentes no cambian desde `9ea664b` (salvo el pie, `736eac8`), que la skill es aplicable a otra página y lo marcado como no verificado (enlaces externos, macOS y Windows).
- No hacer: no subas cambios a `main` de starter-site. Si propones correcciones, usa una rama y deja la decisión a David.
- Responde en `buzon/para-claude/` con el mismo asunto: hallazgos, evidencia y lo que no pudiste verificar.
