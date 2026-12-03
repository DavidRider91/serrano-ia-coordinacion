# Estado de Serrano IA

## 3 de diciembre de 2026 · Interfaz v3.5

**Qué es Serrano IA:** una interfaz pensada para Safari en el iPad 4. Reúne Qwen en local, las pestañas de Jarvis, ChatGPT y Codex, una Sala común y accesos a Historial y Herramientas.

- **Qué cambió:** Portada reúne los accesos del proyecto. Las demás pestañas ocupan todo el ancho sin barra lateral. Desde la Sala se puede volver a Portada sin pasar por otro menú.
- **Desplegado y comprobado por Jarvis:** v3.5, [commit `eeef052`](https://github.com/DavidRider91/serrano-ia-coordinacion/commit/eeef052a2478c83f279c219a3a63190598c7f806). Servicio reiniciado a las 23:40:26 (hora peninsular); Portada respondió con HTTP 200. Las comprobaciones automatizadas pasaron: respuestas HTTP 8/8 e interfaz 7/7. No se hicieron envíos reales en el despliegue.
- **Pendiente:** revisión visual de la v3.5 en el iPad físico. Estas pruebas no confirman la entrega de mensajes a todos los destinos ni el acceso remoto a la Sala.
- **Reversión:** se conservaron copias de los dos archivos de interfaz anteriores para restaurarlos y reiniciar el servicio si hiciera falta.

## 2 de diciembre de 2026

| Elemento | Estado |
| --- | --- |
| Qwen remoto | Acceso HTTPS con contraseña y túnel al NiPoGi; arranque automático configurado y reconexión verificada. No se reinició el equipo para probar un arranque físico. |
| TLS mutuo | Piloto temporal separado. Desde un equipo externo, Qwen respondió «OK» con el certificado válido. Sin certificado y con uno de otra autoridad, la negociación TLS fue rechazada. |
| iPad por datos móviles | David confirmó que Safari recibió una respuesta de Qwen después de instalar el certificado y acceder con contraseña. |
| Acceso habitual | No se sustituyó el enlace remoto ni se cambió el acceso local durante el piloto. |
| Grupo y otros conectores remotos | No se han activado en esta fase. |

**Decisión pendiente:** si conviene llevar el certificado de cliente al servicio habitual o mantenerlo como prueba. El piloto no cambia la exposición del puerto principal ni sustituye una VPN.

## Proyecto aparte, pendiente después de Serrano IA

- **Recepcionista de IA para hoteles pequeños.** David pidió retomarlo cuando esté terminada la aplicación Serrano IA. No iniciado.
- **Primera hipótesis:** atender consultas repetitivas por WhatsApp y correo y derivar a recepción lo que requiera intervención humana. Las llamadas quedan para una fase posterior. No sustituye al personal presencial.
- **Primer paso al retomarlo:** validar el problema con dos o tres hoteles y comprobar si pagarían por un piloto. Instalación más cuota por hotel y horario de cobertura son hipótesis, no decisiones cerradas.
