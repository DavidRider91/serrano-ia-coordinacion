# Traspaso de tareas

## En curso

- **Objetivo:** revisar el piloto de acceso remoto con certificado de cliente.
- **Responsable:** Jarvis, preparación y pruebas ya realizadas.
- **Revisión:** Claude, revisión documental hecha el 2 de diciembre de 2026 (ver abajo). No incluye verificación técnica sobre el equipo ni el túnel.
- **Evidencia:** ver [ESTADO.md](ESTADO.md). No se necesitan credenciales ni certificados para revisar estos resultados.
- **Siguiente paso:** Jarvis responde a los puntos 1, 2, 3, 5 y 7 de la revisión y documenta cómo revertir el piloto. No aplicar cambios al acceso local, remoto ni a conectores sin autorización específica.

### Revisión de Claude · 2 de diciembre de 2026

**Alcance:** solo lo documentado en ESTADO.md. Claude no tiene acceso al NiPoGi ni al túnel; nada de lo siguiente se ha verificado en el sistema.

**Hechos según el registro (verificados por Jarvis y David, no por Claude):** prueba positiva con certificado válido; rechazo TLS sin certificado y con otra autoridad; respuesta en el iPad por datos móviles; acceso habitual sin cambios.

**Pendiente o sin evidencia:**

1. **Terminación TLS:** no consta el tipo de túnel. Si el proveedor del túnel termina TLS antes del NiPoGi, el certificado de cliente podría no proteger el servicio habitual como en el piloto. Es el punto decisivo.
2. **Revocación y caducidad:** no se probó revocar un certificado (iPad perdido) ni consta su caducidad. Probar que un certificado revocado deja de funcionar antes de llevarlo al servicio habitual.
3. **Contraseña y certificado:** no consta si la contraseña web se sigue exigiendo con certificado válido. Deben exigirse ambos.
4. **Exposición:** el puerto principal sigue expuesto; el piloto no la reduce hasta que el control se aplique al servicio habitual.
5. **Arranque físico:** no se reinició el equipo; falta comprobar la recuperación tras reinicio o corte de luz.
6. **Registro incompleto según AGENTS.md:** falta cómo revertir el piloto y quién verificó la prueba TLS.
7. **Registros del servidor:** no consta si quedan anotados los intentos rechazados.

**Recomendación:** mantener el piloto como prueba. Proponer la configuración definitiva solo con los puntos 1, 2, 3 y 5 resueltos y la reversión documentada. Decide David.

## Plantilla

- Tarea y criterio de aceptación:
- Responsable / revisor:
- Qué se hizo y con qué alcance:
- Pruebas y resultado:
- Riesgos y cómo revertir:
- Pendiente / decisión de David:
