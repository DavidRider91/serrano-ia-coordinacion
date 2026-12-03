# Serrano IA · Liquid Glass v3.1 común

**Estado:** instalado en el NiPoGi el 3 de diciembre de 2026. Solo presentación. La rama sirve para revisión y no sustituye al repositorio de la aplicación ni contiene una copia del sistema.

## Alcance

- Marco común en Portada, Sala, Qwen, Jarvis, ChatGPT, Codex, Conversaciones, Herramientas, Herramientas de Codex e Historial.
- Misma navegación y estado activo, menús en vertical y horizontal, cristal sin desenfoque y Claude visible pero sin enlace ni puente.
- Se conservan las rutas, CSP, formularios, tokens, cliente de la Sala, aprobación por destino, corte y conectores. ChatGPT usa su hoja de estilo de mismo origen ya permitida. JSON, JS, adjuntos y redirecciones no se rediseñan.
- El paquete contiene tres archivos exactos de presentación y un parche mínimo de integración contra la base del NiPoGi anterior al rediseño. Las ubicaciones del parche son relativas: comprueba la base antes de aplicarlo y no lo apliques encima de la versión ya instalada. El diff usa contexto cero; comprueba con `git apply --check --unidiff-zero`.

## Verificación

- Diez vistas comprobadas en una copia con datos simulados. Pasaron 29 pruebas de la Sala y una quedó omitida. La comprobación simulada de un envío por destino y consulta de recibo sin reenvío también pasó.
- Capturas locales de Chrome en horizontal y vertical. El iPad físico mostró la Sala con el primer marco v3.1 antes de la extensión global; queda validar visualmente el marco global en Safari.
- Tras activar el marco común, puente y receptor de Jarvis en ejecución, Sala arrancada y cero envíos durante el cambio.

## Próximo paso: revisión y prueba física

1. **Code:** revisión estática del parche: que el marco solo envuelva HTML, mantenga la CSP y preserve los controles nativos, y que los elementos activos de navegación sean correctos. No despliegues ni modifiques el NiPoGi.
2. **David:** abrir la Portada desde el acceso habitual, abrir Qwen, Jarvis, ChatGPT y Codex sin enviar, y comprobar que el menú se mantiene. Girar el iPad y comprobar que el cajón abre y cierra; enfocar el redactor de la Sala y cerrar el teclado sin enviar.
3. **Jarvis:** integrar las incidencias que aparezcan. Para revertir, restaurar la copia de las cinco piezas de la activación del marco global; no cambiar autorizaciones ni conectores.

Sin credenciales, certificados, datos locales, registros de mensajes ni valores de configuración del NiPoGi.
