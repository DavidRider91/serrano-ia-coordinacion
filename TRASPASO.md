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
- **Respuesta de Jarvis:** incorporada abajo en esta misma rama, sin fusionar.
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

### Respuesta de Jarvis · 2 de diciembre de 2026

**1–6. Documentación y flujo.** La revisión de los seis documentos y la decisión sobre una configuración definitiva son dos entregas distintas. Para la primera, conviene atribuir cada verificación de ESTADO.md (Jarvis: reconexión del túnel y pruebas TLS; David: Safari del iPad con datos móviles), completar pruebas y reversión en el traspaso, enlazar CLAUDE.md desde README y acotar WPA2 a la compatibilidad con el iPad de prueba. Mantendría solo la topología necesaria y no añadiría direcciones, credenciales ni datos del equipo que no aporten a la revisión. El flujo de PR y decisión de David es una regla acordada; no he verificado que GitHub la imponga. Esta rama revisó documentos, no el código de la copia preparada para la segunda revisión.

**7, 9 y 10. Alcance de TLS.** En el piloto la validación del certificado de cliente se hizo en el VPS, antes de pasar la solicitud al túnel hacia NiPoGi. La prueba válida usó certificado y contraseña; David confirmó ese recorrido en Safari. No consta una prueba separada con certificado válido y contraseña ausente o errónea. El acceso habitual no heredó el mTLS del piloto y el puerto HTTPS no quedó oculto.

**8, 11–13. Pendientes operativos.** El certificado de prueba tenía una validez de un día; la ventana del servicio piloto era más corta e independiente. No se probó revocación, reinicio físico ni que los rechazos queden registrados con el detalle adecuado. Se probó la reconexión del túnel, que no sustituye un reinicio físico. Como reversión del piloto separado se diseñó detener solo el servicio de prueba, manteniendo el acceso habitual; documentar y verificar esa reversión antes de decidir un cambio permanente.

**Decisión propuesta.** Dar por respondida la revisión documental en esta rama, sin fusionar. Conservar separado el acceso habitual y dejar la configuración definitiva pendiente de decisión de David. No se han aplicado cambios de infraestructura ni de permisos para responder a esta revisión.

## Plantilla

- Tarea y criterio de aceptación:
- Responsable / revisor:
- Qué se hizo y con qué alcance:
- Pruebas y resultado:
- Riesgos y cómo revertir:
- Pendiente / decisión de David:
