# Serrano IA para iPad 4

Borrador funcional del código, no es un IPA ni se ha compilado en este Windows.
Objetivo: iPad A1458, armv7, iOS 10.3.3. Sin dependencias ni credenciales en el proyecto.
WKWebView sin almacenamiento persistente, autenticación Basic manual y validación TLS del sistema. La navegación solo acepta el origen HTTPS local. No es un filtro general de subrecursos HTML: el contenido servido por NiPoGi debe ser de confianza.

## Compilar y firmar
Usar un Mac compatible con una versión de Xcode que conserve armv7 e iOS 10. Xcode 14 o posterior no sirve. Xcode 13.x es un candidato a validar, no una garantía. Ver: https://developer.apple.com/documentation/xcode-release-notes/xcode-14-release-notes/

1. Abrir SerranoIA.xcodeproj. Para una primera prueba sin firma, en la carpeta del proyecto:
   `xcodebuild -project SerranoIA.xcodeproj -target SerranoIA -configuration Release -sdk iphoneos ARCHS=armv7 ONLY_ACTIVE_ARCH=NO CODE_SIGNING_ALLOWED=NO build`
2. Comprobar la arquitectura y versión mínima en el binario con `file` y `otool -l`. Un build sin firma no es instalable.
3. Conectar y autorizar el iPad; seleccionar un equipo de desarrollo y un identificador disponible. Comprobar que se puede emitir un perfil para ese equipo y dispositivo. No publicar ni saltar la firma.
4. Usar la CA local del perfil legítimo ya instalado en el iPad. No exportar claves privadas ni desactivar la comprobación del certificado.

## Aceptación en el iPad
- Abrir por el icono sin Safari; ingresar credenciales solo en el diálogo local; enviar un mensaje inofensivo y verificar respuesta real.
- Probar error de contraseña, cancelar, recargar, reconectar el Wi-Fi, verificar rechazo fuera del origen y ausencia de contraseña persistente tras cerrar la app.
- Solo LAN y desde la IP permitida. El servidor NiPoGi no se modifica en este proyecto.
