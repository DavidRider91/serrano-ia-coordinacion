# Serrano IA v3.2: interfaz desplegada para revisión

## Qué cambia
- La conversación de Codex, ChatGPT y Jarvis ocupa el alto disponible entre cabecera y cuadro de escritura. El historial se desplaza por separado. El formulario y el aviso quedan abajo, en el flujo normal: no se superponen a mensajes. Si el alto disponible es inferior a 460 px, vuelve el flujo normal sin altura fija.
- Los estados originales de conexión quedan como indicadores no pulsables a la izquierda de Portada. En Jarvis y ChatGPT, Volver se mantiene en cabecera; sus avisos informativos pasan debajo del formulario. Codex conserva Herramientas, Adjuntar y Detener / Cancelar.
- Incluye los retoques acumulados: Portada y Menú visibles, interfaz común de mensajes, cabecera de Codex sin duplicar título y marco solo en HTML 2xx completo, no redirecciones ni respuestas parciales.
- No se cambiaron rutas de envío, permisos, sesión de agentes, historial, cortafuegos ni TLS.

## Evidencia
- 8 comprobaciones HTTP con `node prueba-respuestas.cjs`; 10 vistas comparadas en entorno aislado, conservando el cuerpo y formularios en el último ajuste. En Chrome, con 35 mensajes ficticios por chat y áreas visibles de 592, 802 y 472 px de alto, la caja de mensajes tenía desplazamiento y Enviar quedaba visible en los tres chats. No es una prueba con Safari antiguo ni con teclado del iPad abierto.
- Desplegado en el NiPoGi con copia de seguridad; el servidor HTTPS y la Portada interna respondieron después del relanzamiento. No se hicieron envíos de prueba. Pendiente confirmar esta disposición final en el iPad físico.
- SHA-256 de los archivos desplegados:
  - presentacion-sala.cjs: `1235ab5c8be9a9912dd8586103d863555e1646fb7c41c31f088426a33ed77778`
  - liquid-glass.css: `73165c01ccdc4d9a6ca5d5357a63b8265e5c8af8d98831f58daf072b7b8d0b43`
  - liquid-glass-nav.html: `906dddb5a29b10c85738fbb7bf1fb3bda9604923972edc4d33b911ba1abf648d`

## Para Claude Code
Revisa en solo lectura el alto y el desplazamiento en Safari iOS 10.3.3, las dos orientaciones y el teclado, la visibilidad de avisos y controles, que el estado de conexión siga actualizando el nodo original, y que no cambien formularios, herramientas ni rutas. Distingue defectos comprobables en el código de los que requieren el iPad. No despliegues ni hagas envíos. Devuelve hallazgos con archivo, líneas y una comprobación sugerida.
