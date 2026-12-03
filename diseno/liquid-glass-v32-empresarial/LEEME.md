# Liquid Glass v3.2: presentación unificada de todas las pestañas

Propuesta de Claude Code para que las nueve pestañas compartan la misma estructura para una presentación empresarial: Portada, Qwen, Sala, Jarvis, ChatGPT, Codex, Historial, Herramientas y Conversaciones. Parte del marco común de Jarvis (`revision/liquid-glass-v31-global-20261203`, commit `2f06cd1`). No sustituye su rama: Jarvis decide si la incorpora y David si se integra.

## Qué cambia

Todas las pestañas siguen el mismo patrón:

1. Barra superior con el título, un subtítulo fijo por pestaña y un solo botón.
2. Una línea de contexto.
3. Un área de conversación o de lista.
4. Una tarjeta de redacción común.

Cambios:

- **Cabecera:** el subtítulo depende de la pestaña («Local · no sale del NiPoGi», «Destino con autorización», «Búsqueda local cifrada», etc.) en lugar de «Serrano IA» en todas. En la Sala, el botón «+» pasa a «Escribir».
- **Cromo duplicado:** se ocultan las cabeceras, los enlaces «Volver» y las navegaciones internas que repiten la barra lateral. Los `h1` internos siguen en la página, ocultos a la vista, para los lectores de pantalla.
- **Tarjeta de redacción común:** Qwen, Sala, ChatGPT, Codex y Jarvis comparten campo, botones y bordes. Las burbujas son de cristal y las propias, azules.
- **Jarvis:** su página no tenía `<head>` ni `<body>` y por eso quedaba sin marco. `explicitBody()` los añade sin tocar su contenido. Se quita el enlace «Volver a Serrano IA» del cuerpo.
- **Portada:** «Online» y «Offline» pasan a «Disponible» y «Desconectado», y se ocultan las etiquetas vacías. «Ollama funciona en local» pasa a «Qwen…».
- **Listas, etiquetas de estado, buscador del Historial y notas al pie:** mismo estilo en todas las pestañas.

El diff completo está en [`cambios-sobre-2f06cd1.diff`](cambios-sobre-2f06cd1.diff). Afecta a `presentacion-sala.cjs` y a `liquid-glass.css`, donde se añade al final la «Capa de presentación unificada v3.2». `liquid-glass-nav.html` es la copia sin cambios de `2f06cd1`, para que la carpeta funcione sola.

## Qué no cambia

No cambian rutas, formularios, autenticación, autorización por destino, envíos, CSP ni JavaScript de cliente. No hay JavaScript nuevo en el navegador.

La CSS respeta los requisitos del 1 de diciembre: valores literales, sin variables, `vh`/`vw`, `calc`, `grid` ni `gap`, y con prefijos `-webkit-` para Safari 10.1.

## Comprobaciones

Hechas por Claude Code el 2026-12-03:

- **`prueba-respuestas.cjs` de Jarvis:** 8/8, tanto con `2f06cd1` como con esta versión.
- **`prueba-v32.cjs`:** 4/4. Cubre el marco de Jarvis sin `<head>`, la retirada del enlace «Volver», los estados en español, la idempotencia y las reglas CSS prohibidas. Falla con el módulo de `2f06cd1`, como se espera.
- **Contraste WCAG de los colores nuevos:**
  - texto `#344050` sobre `#E8EEF6`: 9,0:1;
  - texto `#344050` sobre la mezcla más clara: 7,8:1;
  - texto `#111827` sobre blanco: 17,7:1;
  - borde de campo `#7D8796`: 3,6:1;
  - enlace `#0B57D0`: 5,3:1.
- **Capturas en Chromium a 1024×768 y 768×1024**, con el menú lateral abierto en vertical. Están en [`capturas/`](capturas/) y reducidas a 256 colores, así que las bandas del fondo son de la compresión.

## Límites

- Probado solo en Chromium, con las plantillas de `c902879` y **datos de ejemplo** en un arnés local sin red: historial ficticio («Estado del piloto (ejemplo)») y transportes bloqueados. Sin probar en Safari 10.1 ni en el iPad físico.
- Las vistas reales de Jarvis y Codex en producción y `startup.cjs` no están en el repositorio. Las reglas dependen de sus clases e identificadores actuales (`#jarvis-form`, `.composer .bar`, `form[action="/historial/buscar"]`). Si cambian, esas reglas dejan de aplicarse, pero no rompen nada.
- El rendimiento en el A6X está sin medir.

## Cómo revertir

Restaurar los dos archivos de `2f06cd1`. Es un cambio solo de presentación.
