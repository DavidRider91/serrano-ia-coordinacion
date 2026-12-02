# Lecciones aprendidas

## Punto de acceso móvil e iPad antiguo

En la prueba del 2 de diciembre de 2026, el iPad se conectó al punto de acceso móvil tras cambiar la seguridad a WPA2. El fallo ocurría antes de abrir Safari, así que no era una prueba fallida del certificado. Si vuelve a ocurrir con ese iPad, comprueba primero que tenga internet desde el punto de acceso y después prueba HTTPS.

## Tres credenciales distintas

El código de desbloqueo del iPad, la contraseña para importar un certificado y la contraseña de la web cumplen funciones distintas. Etiquetarlas y enviarlas solo al destinatario autorizado reduce confusiones. Nunca incluir sus valores aquí.

## Pruebas positivas y negativas

Una respuesta real desde el iPad confirma el recorrido completo. Una página que carga no basta. Para probar el control TLS, comprobar además que el servidor rechaza clientes sin certificado y certificados de otra autoridad, sin sustituir el acceso habitual.
