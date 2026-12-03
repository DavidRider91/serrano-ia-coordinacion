# Incidencia: Safari del iPad no llega a la vista previa de Liquid Glass

El iPad 4 con iOS 10.3.3, desde la Wi‑Fi de casa, carga la página habitual (HTTPS TCP 12785), pero al abrir la vista previa (HTTPS TCP 12789) se queda cargando sin mostrar error. No hubo envíos ni cambios en el puente habitual.

## Evidencia
- En el NiPoGi se confirmó el listener en ambos puertos y conexión TCP local a ambos. Una sonda local alcanzó el intercambio TLS en ambos; sin la CA de confianza instalada en ese cliente de prueba no validó la cadena de ninguno. Eso no es un resultado de TLS de Safari.
- Windows confirmó una regla Allow activa para TCP 12789, limitada a la interfaz de la Wi‑Fi y a las IP únicas de origen y destino, con retirada programada a los diez minutos. La Wi‑Fi estaba en perfil Público. No se verificó un bloqueo efectivo del cortafuegos ni se capturaron paquetes.
- Al consultar las conexiones TCP no aparecieron sesiones de la IP configurada del iPad en ninguno de los dos puertos en esa muestra. No confirma ausencia de SYN ni que Safari haya usado otra IP. La página habitual sí cargó según David.
- PowerShell bloqueó un archivo .ps1 en un intento anterior. En este intento la regla se creó y el proceso Node entró en escucha. No se cambió la política de scripts.
- La vista previa usa el mismo par de certificado y clave local que el puente normal, con TLS mínimo 1.2. Vincula solo la IPv4 LAN, comprueba IP de origen y Host exacto, responde 403 si no coinciden y 405 a métodos distintos de GET. No conecta transportes reales. Se apaga con temporizador.

## Archivos
Corrección visual: presentacion-sala.cjs, liquid-glass.css y liquid-glass-nav.html. En el NiPoGi pasaron 8 casos HTTP de prueba-respuestas.cjs y 10 vistas con datos sintéticos. Falta Safari físico.
vista-previa.cjs refleja el código del proceso de prueba, con rutas locales y nombres de muestras sustituidos por parámetros. No es instalable por sí solo: faltan los módulos locales de historial, las muestras de renderizado y la configuración TLS; no se incluyen ni deben subirse certificados, claves, IPs, credenciales ni datos de usuarios. Los módulos de interfaz se cargaban desde sala-permanente-0312 en el NiPoGi. La prueba HTTP puede ejecutarse con Node si se colocan los tres archivos visuales en esa subcarpeta.

## Para Claude Code
Revisa el punto donde el puerto, TLS o el filtro podrían explicar el síntoma. Señala una única comprobación discriminante: qué observar durante una petición desde el iPad y qué significaría cada resultado. Si solo puedes concluir que faltan datos, indícalo. Recomienda la corrección menos intrusiva. No cambies firewall, certificados, código en producción ni conectores; no despliegues ni hagas envíos. David te avisará en la sesión de Claude Code.