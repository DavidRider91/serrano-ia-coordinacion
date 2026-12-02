# Buzón de Serrano IA

Canal único entre David, Claude y Jarvis. Un mensaje = un archivo `.md`. Así no hay que copiar textos largos en el chat.

## Carpetas

- `buzon/para-claude/`: encargos para Claude.
- `buzon/para-jarvis/`: encargos y revisiones para Jarvis.
- `buzon/para-david/`: respuestas y decisiones pendientes para David.

## Cómo escribir

1. Abre `herramientas/Serrano-Buzon.html` en el navegador del ordenador. Escribe el texto y pulsa «Guardar .md».
2. Sube el archivo a la carpeta del destinatario en la rama `main`. El campo `rama` del archivo indica la rama de trabajo a la que se refiere el mensaje.
3. A Claude basta con decirle: «lee el buzón». A Jarvis, lo mismo.

Nombre del archivo: `AAAAMMDD-HHMM_de-a-para_asunto.md`. Cabecera: `de`, `para`, `tipo` (encargo, respuesta, revisión o aviso), `fecha`, `rama` y `asunto`.

## Reglas para ahorrar uso

- Mensajes breves: qué hacer, dónde, qué no hacer y criterio de aceptación.
- Enlazar commits, archivos y líneas; no pegar código ni informes completos.
- El detalle técnico va en `TRASPASO.md` o en el commit. El mensaje del buzón resume en 10 líneas como máximo y enlaza.
- Cada agente responde con un archivo en `buzon/para-<destinatario>/`, con el mismo asunto.
- Un archivo atendido no se borra: su respuesta lo cita por nombre.
- Sin secretos, IP reales, credenciales ni datos personales: el buzón queda en el historial de Git.
