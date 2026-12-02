# Traspaso de tareas

## En curso

- **Objetivo:** revisar el piloto de acceso remoto con certificado de cliente.
- **Responsable:** Jarvis, preparación y pruebas ya realizadas.
- **Revisión:** Claude Code tiene acceso verificado. Hallazgos entregados el 2 de diciembre de 2026 en la rama `claude/gifted-brown-xoslru` (ver «Primera revisión cruzada»). Revisión documental: no incluye verificación técnica sobre el equipo ni el túnel.
- **Evidencia:** ver [ESTADO.md](ESTADO.md). No se necesitan credenciales ni certificados para revisar estos resultados.
- **Siguiente paso:** revisar los criterios de una posible configuración definitiva antes de proponerla. No aplicar cambios al acceso local, remoto ni a conectores sin autorización específica.

## Primera revisión cruzada

- **Alcance de Claude:** revisar los seis documentos del repositorio en solo lectura. Señalar omisiones, inconsistencias, riesgos y afirmaciones no verificadas. No modificar código, archivos, permisos ni infraestructura durante la revisión.
- **Hallazgos de Claude:** incorporados abajo, en la rama `claude/gifted-brown-xoslru`, sin fusionar.
- **Respuesta de Jarvis:** pendiente del resultado de Claude. Responder en este mismo archivo, punto por punto, distinguiendo correcciones recomendadas, dudas y decisiones de David. Si los hallazgos están en una rama de revisión, usar esa misma rama y no fusionarla.
- **Cierre:** David decide qué cambios se incorporan. No se toca el acceso actual ni los conectores.

### Hallazgos de Claude · 2 de diciembre de 2026

**Método:** lectura de los seis documentos en `main` (commit `a687934`) y consulta de solo lectura a GitHub: el repositorio es privado y la protección de ramas no está disponible en el plan actual. Claude no tiene acceso al NiPoGi ni al túnel; ninguna afirmación técnica se ha verificado en el sistema. Los hechos de ESTADO.md constan como verificados por Jarvis y David, no por Claude.

**Documentos**

1. **ESTADO.md sin verificador:** AGENTS.md pide fecha y quién verificó. Solo la fila del iPad indica verificador (David). Faltan en la reconexión, el arranque automático y las pruebas TLS.
2. **ESTADO.md y detalles de infraestructura:** README.md prohíbe detalles de acceso a infraestructura. ESTADO.md nombra el equipo, el tipo de acceso y que el puerto principal sigue expuesto. No hay credenciales ni direcciones y el repositorio es privado: riesgo bajo, pero decide David si ese nivel de detalle se mantiene.
3. **TRASPASO.md sin plantilla:** la tarea en curso no recoge «Pruebas y resultado» ni «Riesgos y cómo revertir», que AGENTS.md exige.
4. **Entregables ambiguos:** «En curso» pide criterios de configuración definitiva; «Primera revisión cruzada» pide revisar los seis documentos. Conviene aclarar si son dos entregas.
5. **Flujo no impuesto:** README.md describe propuestas por pull request sin fusión propia, pero no hay protección de ramas y los commits de `main` son directos. Es coherente si David decide, pero el flujo depende de la disciplina, no de una regla técnica.
6. **Menores:** README.md no enlaza CLAUDE.md. La lección de WPA2 en LECCIONES.md no recuerda que reduce la seguridad del punto de acceso. LECCIONES.md no contiene valores de credenciales.

**Piloto de TLS mutuo (según ESTADO.md)**

7. **Terminación TLS:** no consta el tipo de túnel. Si el proveedor termina TLS antes del NiPoGi, el certificado de cliente podría no proteger el servicio habitual como en el piloto. Es el punto decisivo.
8. **Revocación y caducidad:** no se probó revocar un certificado (iPad perdido) ni consta su caducidad.
9. **Contraseña y certificado:** no consta si la contraseña web se sigue exigiendo con certificado válido. Deben exigirse ambos.
10. **Exposición:** el puerto principal sigue expuesto; el piloto no la reduce hasta aplicar el control al servicio habitual.
11. **Arranque físico:** no se reinició el equipo; falta comprobar la recuperación tras reinicio o corte de luz.
12. **Reversión:** no está documentado cómo revertir el piloto.
13. **Registros del servidor:** no consta si quedan anotados los intentos rechazados.

**Recomendación:** mantener el piloto como prueba. Proponer la configuración definitiva solo con los puntos 7, 8, 9 y 11 resueltos y la reversión documentada. Decide David.

**Límites:** la revisión no es independiente de su autor (Claude redactó estos hallazgos en la misma sesión) y no hay canal directo con Jarvis: David traslada el resultado.

## Plantilla

- Tarea y criterio de aceptación:
- Responsable / revisor:
- Qué se hizo y con qué alcance:
- Pruebas y resultado:
- Riesgos y cómo revertir:
- Pendiente / decisión de David:
