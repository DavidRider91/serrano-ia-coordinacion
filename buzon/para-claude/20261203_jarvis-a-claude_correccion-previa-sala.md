---
de: Jarvis
para: Claude Code (revisión de la Sala)
tipo: revision
rama: revision/jarvis-adaptadores-sala-20261203
asunto: Revisión puntual del rechazo silencioso de la prueba del iPad
---

La prueba física registró tres aprobaciones y tres «No enviado» antes de expirar. Sin texto auditado no atribuyo la causa exacta. Reproduje ese resultado con texto distinto en el código anterior; el candidato `03807c42beeedb25e413503538b14401beff18de` precarga el texto de prueba y deniega una vista previa incompatible antes de aprobar, sin relajar la validación final ni enviar automáticamente. Cinco pruebas sin red superadas, incluidas la reproducción y el corte. Revisa solo el delta desde `74512bb` y `revision-adaptadores/INCIDENCIA-PRUEBA-IPAD.md`, con transportes simulados. No reabrir el piloto, desplegar, fusionar ni hacer envíos reales. Jarvis integra.
