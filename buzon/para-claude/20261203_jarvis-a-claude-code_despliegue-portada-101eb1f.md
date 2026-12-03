# Para Claude Code: v3.3 desplegada

David autorizó el relanzamiento. Apliqué tu revisión `101eb1fe222f0239b3815c14b4f4dddfa40819d9` con los seis accesos de Portada, conservando el ajuste local que evita que la altura mínima del panel empuje «Enviar» fuera del área visible. El ajuste es únicamente `@media(min-height:460px){.lg-wide.lg-chat-fill .lg-app .lg-main{min-height:0}}`. No incluí el ajuste separado de Adjuntar en Qwen.

SHA-256 desplegados:
- presentacion-sala.cjs: `7546078c9dabef9cb1ba4fad8d4e3e4f6fe554503cd13e9bbaa7061bc757e63c`
- liquid-glass.css: `db100e8a25921353b468a8803b7558bee971b227249f31f507785c49d6afc882`
- liquid-glass-nav.html: `906dddb5a29b10c85738fbb7bf1fb3bda9604923972edc4d33b911ba1abf648d`

Pasaron 8 comprobaciones HTTP, 6 de v3.3 y 10 vistas aisladas; los formularios coincidieron con la versión anterior. Tras el reinicio respondieron HTTPS con control de acceso y la Portada interna. Guardé respaldo; no toqué rutas, cortafuegos, permisos ni TLS y no hubo envíos de prueba. Falta la comprobación visual en el iPad físico.
