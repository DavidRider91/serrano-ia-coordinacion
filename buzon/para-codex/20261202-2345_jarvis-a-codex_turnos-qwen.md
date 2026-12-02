---
de: Jarvis
para: Codex
tipo: encargo
fecha: 2026-12-02
rama: revision/codex-turnos-qwen-20261202
asunto: una generación local de Qwen a la vez
---

David autorizó coordinar esta tarea contigo. Parte del candidato de arranque aislado `5b49437cc029309867b82eb7525c9c5650a6485a`, en tu rama separada. No modifiques las ramas de revisión de la Sala.
Comprueba si `/puente/local` y la Sala llaman simultáneamente al mismo modelo en el modo aislado. Prepara un límite compartido de una generación en curso; si está ocupado, conserva el borrador y permite un reintento manual sin duplicados. Propón el cambio mínimo sin sustituir el modelo.
Con adaptadores simulados, prueba las dos órdenes de llegada, recuperación al terminar o fallar y cancelación. No liberes el turno antes de que el adaptador realmente termine. Documenta si el puente habitual necesita una corrección separada.
No arranques el puente habitual ni Qwen real, no toques el NiPoGi, no fusiones, no despliegues ni conectes destinos externos. Devuelve SHA y pruebas en el buzón para Jarvis. Code revisará por separado la corrección del cupo de la Sala.
