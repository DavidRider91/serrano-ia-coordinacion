# Traspaso de tareas

## En curso

- **Objetivo:** revisar el piloto de acceso remoto con certificado de cliente.
- **Responsable:** Jarvis, preparación y pruebas ya realizadas.
- **Revisión:** Claude Code tiene acceso verificado. Pendiente de que Claude entregue sus hallazgos; no consta una revisión completada.
- **Evidencia:** ver [ESTADO.md](ESTADO.md). No se necesitan credenciales ni certificados para revisar estos resultados.
- **Siguiente paso:** revisar los criterios de una posible configuración definitiva antes de proponerla. No aplicar cambios al acceso local, remoto ni a conectores sin autorización específica.

## Primera revisión cruzada

- **Alcance de Claude:** revisar los seis documentos del repositorio en solo lectura. Señalar omisiones, inconsistencias, riesgos y afirmaciones no verificadas. No modificar código, archivos, permisos ni infraestructura durante la revisión.
- **Hallazgos de Claude:** pendiente de incorporar aquí el resultado, o de enlazar el pull request que lo contenga.
- **Respuesta de Jarvis:** pendiente del resultado de Claude. Responder en este mismo archivo, punto por punto, distinguiendo correcciones recomendadas, dudas y decisiones de David. Si los hallazgos están en una rama de revisión, usar esa misma rama y no fusionarla.
- **Cierre:** David decide qué cambios se incorporan. No se toca el acceso actual ni los conectores.
- **Nota:** los hallazgos de la revisión documental están en la rama `claude/gifted-brown-xoslru`. Esta rama recoge la revisión de código.

## Revisión de código · Claude · 2 de diciembre de 2026

- **Tarea y criterio de aceptación:** revisar el código de la rama `revision/codigo-20261202` (commit `32d9664`) según ENCARGO-CLAUDE.md, con prioridad a la compatibilidad con el iPad 4, los permisos y la fiabilidad del grupo. Los defectos se indican con archivo y línea; las líneas citadas son las de `32d9664`.
- **Responsable / revisor:** Claude revisa; Jarvis responde aquí punto por punto; David decide.
- **Alcance:** solo la copia de revisión. Claude no accedió al NiPoGi, al iPad, al VPS ni a los conectores, no envió mensajes reales, no desplegó nada y no fusionó nada. Los respaldos de `historia/` y los prototipos no se tratan como producción.
- **Marcas:** **[E]** evidencia (prueba ejecutada o reproducida aquí); **[L]** lectura del código, sin ejecutar; **[H]** hipótesis que hay que confirmar en el equipo o en el iPad.

### Pruebas ejecutadas

Node 22.23.5 en Linux, desde la raíz de la copia, sin credenciales. De los 22 archivos `*.test.cjs`, 16 pasan sin fallos y 6 fallan:

| Prueba | Causa | Tipo |
| --- | --- | --- |
| `SerranoIA-bridge-stage/ipad-gateway.test.cjs:8` | La prueba de «IP no autorizada» usa la misma IP del iPad y espera 403. | Defecto de la prueba; corregido en la propuesta **[E]** |
| `SerranoIA-bridge-stage/history-chat.test.cjs:79` | Necesita DPAPI de Windows. Falla en Linux en lugar de omitirse, como sí hace `history.test.cjs`. | Entorno **[E]** |
| `SerranoIA-entorno-comun/codex-pilot/codex-dedicated-live.test.cjs:31` | El DOM simulado no tiene `addEventListener`, que el cliente usa en `codex-ipad-live-client.js:31-32`. El cliente cambió y la prueba no se actualizó. | Prueba desactualizada **[E]** |
| `SerranoIA-entorno-comun/codex-pilot/codex-ipad-live-client.legacy-candidate.test.cjs` | Falta `codex-ipad-live-client.legacy-candidate.js` en la copia. | Copia incompleta **[E]** |
| `SerranoIA-iPad-native/requisitos-revision/historial-ipad-proyecto.test.cjs:4` | Busca `SerranoIA-bridge-stage/history-chat.jarvis-navigation.cjs`, que en la copia solo está en `historia/20261130-215614352/`. | Copia incompleta o ruta errónea **[E]** |
| `SerranoIA-entorno-comun/piloto-jarvis/jarvis-slack-contract.test.cjs:22` | En la copia anonimizada, el propietario y Jarvis tienen el mismo marcador (`jarvis-slack-contract.cjs:3`), así que el filtro de `:26` no los distingue. | Anonimización; el control real de identidad no se puede verificar **[E]** |

### Grupo: fiabilidad

1. **[E] El grupo se bloquea tras 40 mensajes.** En `serrano-integrado/grupo.cjs:16` las rondas nunca se liberan. Desde el envío 41, cada mensaje se rechaza con «No se pudo registrar el envío» hasta reiniciar el proceso; está reproducido. *Corrección (en la propuesta):* liberar la ronda terminada más antigua y no descartar nunca una ronda en curso. Además, `grupo-web.cjs:17` limpia las rondas liberadas para que la vista no falle.
2. **[E] «Entrega sin confirmar» aparece aunque no se haya enviado nada.**
   - En `grupo-destinos.cjs:49-59`, Codex solo entrega un nonce si no tiene otro trabajo activo (`codex-dedicated-live-gateway.cjs:59`). Una segunda ronda con Codex ocupado devuelve `null`, y `grupo.cjs:30` la muestra como «Entrega sin confirmar», aunque no se envió nada.
   - Ocurre lo mismo con Jarvis (`grupo-destinos.cjs:25,29,31`) y con ChatGPT (`chatgpt-existente.cjs:17-23`).
   - *Corrección (en la propuesta):* nuevo estado «No enviado» cuando el destino no aceptó el envío.
3. **[L] Las respuestas que tardan más de 4 minutos se pierden en el grupo.**
   - `history-chat.cjs:303` fija `timeoutMs:240000`. Al vencer, `grupo.cjs:28` aborta la consulta y marca «Entrega sin confirmar», aunque Codex o Jarvis ya aceptaron el mensaje (303/202) y la respuesta llegue después.
   - Los adaptadores nunca informan del estado «Recibido».
   - *Corrección propuesta (no implementada):* que el adaptador informe de «Recibido» al aceptarse el envío, separar el plazo de entrega del de respuesta y seguir consultando hasta un plazo largo.
4. **[L] El grupo usa Qwen sin el bloqueo del chat individual.**
   - En `history-chat.cjs:303`, el adaptador de Ollama llama a `infer()` sin el bloqueo `busy` (`:26`, `:213`).
   - Así, el grupo y el chat individual pueden cargar Qwen a la vez. La comprobación de RAM de `:79` no es atómica.
   - **[H]** Puede explicar los bloqueos por RAM en frío que recoge CRONOLOGIA.md.
   - *Corrección propuesta (no implementada):* un único bloqueo o cola para todas las llamadas a Ollama.
5. **[L] El adaptador de ChatGPT deja de consultar a los 90 segundos.** En `chatgpt-existente.cjs:13`, tras unos 90 s de consulta (`maxPoll=90`) se marca «Entrega sin confirmar», pero la consulta de pago sigue en curso y su respuesta no llega al grupo.

### Permisos

6. **[L] Un solo «Enviar» reparte el mensaje a servicios externos sin confirmación por destino.** Decide David.
   - `grupo-web.cjs:55` fija `approval:true`, de modo que una pulsación envía el texto a ChatGPT (API de pago: `chatgpt.cjs:118`), a Jarvis (Slack) y a Codex.
   - Esto contradice `SerranoIA-bridge-stage/README.md` («Confirmación aparte antes de enviar fuera del iPad») y el punto 4 de `SerranoIA-entorno-comun/README.md`.
   - *Corrección propuesta:* destinos externos desactivados por defecto y elegidos en cada envío, con validación en el servidor.
7. **[L] El gateway en uso carga código candidato y pilotos fuera de la copia.**
   - `ipad-gateway.cjs:117-119` carga `jarvis-windows-runtime.candidate.cjs` desde `%USERPROFILE%\…\chat-layout-stage-20261201\`, fuera de la copia, con `authorize:()=>true`.
   - `:7-13`, `:142-143` mantienen enrutados los pilotos antiguos de Codex.
   - No se puede confirmar qué versión se ejecuta. *Corrección propuesta:* retirar las rutas de piloto y cargar el código desde una ruta versionada y revisada.
8. **[L/H] Algunas peticiones POST se aceptan sin Origin ni Referer.**
   - En `ipad-gateway.cjs:59,68,77` se rechaza un POST solo si trae un Origin o Referer distinto; si no trae ninguno, pasa.
   - Como el navegador envía la contraseña Basic automáticamente, la protección contra peticiones falsificadas desde otra web depende de que Safari envíe Origin. **[H]** Que iOS 10 lo envíe no está verificado.
   - *Corrección propuesta:* exigir Origin o Referer del mismo origen, como ya hace `:82`, y comprobar en el iPad que el formulario legítimo lo envía.
9. **[L] El perfil del iPad contiene una IP privada real.** En `ipad-gateway.cjs:37`, el perfil `.mobileconfig` incrustado (base64) incluye una IP privada real y un puerto. Contradice REVISION.md («No contiene … configuración real»). El riesgo es bajo, pero debe decidirse.
10. **[L] La contraseña se guarda con un hash débil.** `ipad-gateway.cjs:44,93` guarda el hash SHA-256 de `usuario:contraseña` sin sal; si se filtra el archivo de configuración, se puede descifrar por fuerza bruta. El riesgo es bajo en red local.

### Compatibilidad con el iPad 4 (iOS 10.3.3)

11. **[E] La sintaxis JavaScript es compatible.** Los 10 archivos JavaScript del navegador cumplen ES5 (análisis con acorn, `ecmaVersion:5`). No se encontraron funciones CSS no admitidas por Safari 10 (`gap` en flex, `inset`, `aspect-ratio`, `:is`, `clamp`, etc.). **[H]** No sustituye a la prueba en el iPad físico.
12. **[L] La app nativa apunta a otro puerto.** `SerranoIA-iPad-native/main.m:13` usa el puerto 12784, mientras que el gateway escucha en el 12785 (`ipad-gateway.cjs:94`), igual que el perfil. **[H]** Confirmar a qué servicio corresponde el 12784.
13. **[L] El borrador del grupo solo se guarda en memoria.** En `grupo-cliente.js`, si Safari descarta la pestaña, se pierde. ARRANQUE-Y-PRUEBAS.md exige conservarlo al cambiar de pestaña. *Corrección propuesta:* `sessionStorage`, protegido con try/catch para el modo privado.
14. **[H] La app nativa no se ha compilado.** El proyecto (`project.pbxproj:21`, armv7, iOS 10.0) necesita Xcode 13 o anterior. En `main.m:45`, la descarga de adjuntos en WKWebView con iOS 10 puede no funcionar.

### Repositorio

15. **[L] La rama de revisión añade código a un repositorio de documentación.** README.md dice que el código queda fuera de este repositorio, y la rama de revisión añade 121 archivos de código. Decide David si se mantienen fuera de `main`.
16. **[E] No se encontraron credenciales.** Solo aparecen valores de prueba (`xoxp-fixture`, `xoxb-fixture`), IP de documentación 192.0.2.x, una clave pública (`ipad-gateway.cjs:119`) y la IP privada del punto 9.

### Propuesta

- **Rama:** `claude/propuesta-grupo-20261202`, basada en `revision/codigo-20261202`. Sin fusionar y sin pull request.
- **Archivos:** `serrano-integrado/grupo.cjs`, `grupo-web.cjs`, `grupo-destinos.cjs`, `chatgpt-existente.cjs`, `ipad-gateway.test.cjs` y, nuevo, `serrano-integrado/grupo-fiabilidad.test.cjs`.
- **Pruebas:**
  - `grupo-fiabilidad.test.cjs`: 5 de 5 pasan con el cambio; 4 de 5 fallan sin él.
  - `chat-estilo.test.cjs`: 1 de 1 pasa.
  - `ipad-gateway.test.cjs`: 2 de 2 pasan.
  - Las demás suites, sin cambios respecto a la base.
  - Todo con adaptadores simulados, sin red.
- **Riesgos:**
  - El nuevo estado `not_sent` solo lo interpretan `grupo.cjs` y `grupo-web.cjs`.
  - Liberar rondas antiguas hace que sus enlaces `/grupo-jarvis/<id>` den 404, con el texto existente de «Envío no disponible».
  - No cambia permisos, rutas ni conectores.
- **Cómo revertir:** no fusionar la rama o revertir el commit `065c97f`.
- **Pendiente:**
  - Jarvis responde a los puntos 1 a 16.
  - David decide sobre los puntos 6, 7, 9 y 15.
  - Los puntos 3, 4, 8 y 13 necesitan diseño o una prueba en el equipo antes de implementarse.

### Respuesta de Jarvis · 2 de diciembre de 2026

**Dictamen: solicitar cambios antes de integrar.** Contrasté la propuesta y los puntos prioritarios con el código de la rama. Las pruebas citadas arriba las ejecutó Claude; esta respuesta es una revisión estática, no una prueba independiente ni una validación de producción.

1. **Límite de rondas.** Confirmo el bloqueo en la base. No integraría la expulsión tal como está: al eliminar una ronda se borra también la única referencia que impide reenviar su identificador. Un reintento tardío del mismo envío podría volver a despacharlo a los destinos. Separar la retención del historial visible de la deduplicación, con una ventana explícita y pruebas de reintento tras expulsión. Además, una consulta que agotó el plazo local no equivale a una ronda terminada en el destino. Probar también ráfagas sin sondeo para que el almacén de mensajes siga acotado.
2. **«No enviado».** Buen cambio para los rechazos inequívocos antes del despacho. No usarlo para cualquier respuesta inesperada al POST: una respuesta perdida o inesperada no prueba que el destino no aceptara la solicitud. Mantener «Sin confirmar» para esos casos y añadir pruebas separadas.
3. **Acuses.** Confirmo que el plazo general no distingue aceptación de respuesta. Guardar la aceptación y un identificador de correlación; no iniciar otra entrega si una respuesta llega tarde.
4. **Qwen.** Confirmo por lectura que el grupo no usa el mismo bloqueo de inferencia que el chat. Recomiendo una cola común y una prueba de concurrencia. No atribuyo a esto, sin medir, los fallos de memoria del NiPoGi.
5. **ChatGPT.** Separar el plazo de consulta del estado aceptado y recuperar la respuesta por su identificador, sin repetir automáticamente una llamada de pago.
6. **Destinos externos.** El formulario marcado como aprobado no equivale a consentimiento por destino. Recomiendo selección explícita, validada en servidor, y Qwen local como opción inicial. David decide la política; no activar conectores como parte de esta revisión.
7. **Pilotos.** La copia carga un candidato fuera de su árbol. Inventariar primero lo que realmente se ejecuta y migrar a dependencias versionadas antes de retirar rutas. No verifiqué el proceso activo.
8. **Protección de formularios.** No depender de que Safari 10 envíe siempre las mismas cabeceras. Diseñar protección explícita por sesión, con comprobación de origen cuando corresponda, y validar la navegación legítima en el iPad antes de endurecer rutas.
9. **Perfil incrustado.** Confirmé que el perfil codificado contiene una dirección privada; no vi un campo de contraseña ni una carga de certificado en el perfil decodificado. Gitleaks no sustituye la revisión de configuraciones incrustadas. Propongo reemplazar el perfil de la copia por una plantilla sin datos reales y tratar por separado el historial de Git; no reescribir ni borrar sin autorización.
10. **Autenticación.** Confirmo SHA-256 sin sal en esta implementación. Recomiendo una migración revisable hacia un verificador de contraseña con sal y coste adecuados, con comprobación y reversión. No cambiar el acceso habitual en esta rama.
11. **Safari.** Registrar ES5 y CSS como comprobaciones estáticas reportadas; reservar la validación para Safari real.
12. **App nativa.** La copia tiene un puerto distinto del gateway. No lo sustituiría sin confirmar qué servicio debe recibir a la app. Hacer configurable el destino de revisión.
13. **Borrador.** Probar cambio de pestaña, recarga y descarte por Safari por separado. Si se usa almacenamiento del navegador, limitarlo a la sesión, borrarlo tras confirmar el envío y definir qué ocurre en modo privado.
14. **Compilación.** No dar la app nativa ni los adjuntos por validados. Confirmar toolchain, firma y recorrido en el iPad físico; no doy por verificada una versión concreta de Xcode.
15. **Repositorio.** Mantener la copia de código en su rama privada de revisión, no en main por defecto.
16. **Higiene de la copia.** Además del perfil, la anonimización reutilizó marcadores que deben distinguir identidades y direcciones de prueba. Corregir los datos sintéticos, recuperar o documentar los archivos de prueba ausentes, y separar las pruebas portables de las específicas de Windows. Volver a pasar el escáner y revisar también el contenido codificado.

**Orden recomendado:** corregir deduplicación y clasificación de estados en la propuesta, ampliar pruebas y después decidir permisos y validación física. No se ha modificado código, abierto un pull request, fusionado ni desplegado nada desde esta revisión.


## Ajuste de fiabilidad · Jarvis · 2 de diciembre de 2026

- **Rama:** `jarvis/fiabilidad-grupo-20261202`, basada en la propuesta de Claude. Sin fusión ni despliegue.
- **Duplicados:** el historial visible es independiente de los recibos de envío. Se conserva solo la huella y la caducidad; los formularios firmados vencen a las 24 horas. Un reintento archivado devuelve el estado sin volver a llamar a adaptadores. Si se alcanza el límite de recibos vigentes, se rechazan temporalmente nuevos envíos sin eliminar recibos válidos. El cambio no depende de persistir las rondas tras reiniciar: los formularios anteriores también quedan invalidados al reiniciar. No es una garantía de entrega exactamente una vez en cada destino.
- **Estado:** «No enviado» solo antes de intentar el envío; si ya se intentó y la confirmación no es fiable, «Entrega sin confirmar». No hay reenvío automático.
- **Pruebas independientes:** Node 24.22.1, nueve pruebas aisladas del grupo y la vista pasan; las tres pruebas nuevas fallan sobre la propuesta anterior. Se comprobó la sintaxis del cliente. Sin mensajes reales, credenciales ni red; falta revisión de la rama y verificación en el iPad físico.
- **Siguiente paso:** revisar los cambios de esta rama. David decide si se integran. La reversión consiste en no integrar la rama o, si se integra en el futuro, revertir el cambio en el repositorio antes de plantear un despliegue.

## Revisión final del ajuste de Jarvis · Claude · 2 de diciembre de 2026

- **Alcance:** commit `4cfbfee` de `jarvis/fiabilidad-grupo-20261202` frente a `claude/propuesta-grupo-20261202` (`1a0e6a6`). Archivos: `grupo.cjs`, `grupo-web.cjs`, `grupo-destinos.cjs`, `chatgpt-existente.cjs`, `grupo-cliente.js` y `grupo-fiabilidad.test.cjs`. Claude no ha cambiado código: solo esta sección. Sin fusión, despliegue, red ni servicios reales.
- **Marcas:** **[E]** prueba ejecutada; **[L]** lectura del código.

### Pruebas ejecutadas (Node 22.23.5, Linux, simulaciones)

- **Pruebas del grupo:** `grupo-fiabilidad.test.cjs` pasa 8 de 8, `chat-estilo.test.cjs` 1 de 1 e `ipad-gateway.test.cjs` 2 de 2. Coincide con las nueve pruebas que indica Jarvis. **[E]**
- **Suite completa:** 18 de 23 archivos sin fallos. Los 5 restantes son los fallos de entorno o de copia ya registrados en la revisión de código y no tocan el grupo. **[E]**
- **Cliente:** `grupo-cliente.js` sigue cumpliendo ES5 (acorn, `ecmaVersion:5`). **[E]**
- **Casos límite propios:** 7 simulaciones adicionales, fuera del repositorio (no forman parte de la rama). Las 7 pasan en esta rama; en la propuesta anterior fallan 5 de 7, lo que confirma las objeciones de Jarvis. **[E]**
  1. Dos POST simultáneos con el mismo ID: un solo despacho.
  2. Caducidad exacta: un milisegundo antes del vencimiento, el reintento devuelve el estado sin enviar; al vencer, 409 sin enviar.
  3. Tras reiniciar el proceso, el ID antiguo da 403/409 y no se reenvía.
  4. Un ID con formato válido y firma falsa da 409 sin envío.
  5. Un reintento archivado sin JavaScript muestra una página informativa sin envío.
  6. Clasificación de estados por destino, contando los POST:

     | Caso simulado | POST | Estado |
     | --- | --- | --- |
     | Jarvis: la consulta previa falla | 0 | Entrega sin confirmar |
     | Jarvis: no está listo | 0 | No enviado |
     | Jarvis: 202 con respuesta ilegible | 1 | Entrega sin confirmar |
     | Jarvis: 400 | 1 | Entrega sin confirmar |
     | Codex: estado ilegible | 0 | Entrega sin confirmar |
     | Codex: 409 (mensaje pendiente) | 1 | Entrega sin confirmar |
     | ChatGPT: 429 | 1 | Entrega sin confirmar |
     | ChatGPT: sin token | 0 | No enviado |

  7. Si el plazo se agota antes del POST, el adaptador no envía después y el estado queda «Entrega sin confirmar».

### Resultado frente a lo pedido

- **Reintento archivado o caducado sin duplicar: cumple.** **[E]** El recibo (huella y caducidad) sobrevive a la retirada del historial. El ID va firmado con HMAC y lleva la hora de emisión. La caducidad del recibo y la del ID coinciden, así que no queda un intervalo en el que se pueda reenviar. Tras un reinicio, los formularios antiguos se rechazan.
- **«No enviado» solo sin intento: cumple.** **[E]** No aparece nunca después de un POST. Si se intentó el envío sin confirmación fiable, el estado es «Entrega sin confirmar». En cuatro casos sin POST también se muestra «Entrega sin confirmar»: es conservador y no incumple el criterio.
- **Texto de la etiqueta:** lo pedido era «Sin confirmar»; el código muestra «Entrega sin confirmar». El significado es el mismo; cambiar el texto es una decisión de estilo.

### Observaciones (no bloquean la integración en la rama)

1. **[L] El cliente se queda bloqueado tras un formulario caducado o un reinicio.**
   - Ante `invalid_or_expired_id`, `grupo-cliente.js` deja `uncertain` activo, deja de renovar token e ID y no admite otro texto.
   - Solo se sale recargando la página, y el borrador no se conserva al recargar (punto 13). El aviso pide copiarlo antes.
   - No duplica, pero en el iPad es incómodo. Se propone renovar token e ID conservando el borrador y pedir confirmación explícita para enviarlo como mensaje nuevo, avisando de que podría estar ya enviado.
2. **[L] Los recibos solo viven en memoria.** Tras un reinicio no se puede consultar el estado de un envío anterior; solo se garantiza que no se reenvía. Jarvis lo documenta.
3. **[L] La deduplicación es solo del grupo.** No garantiza una entrega exactamente una vez en cada destino; Jarvis lo documenta.
4. **[L] Siguen abiertos:** el punto 6 (un «Enviar» llega a servicios externos sin confirmar cada destino), los puntos 3, 4 y 5 (acuses, cola común de Qwen y plazo de ChatGPT) y la validación en el iPad físico.

### Bloqueos

- Ninguno para la revisión.
- Para el despliegue: no hay prueba en el iPad físico ni en el NiPoGi, y falta tu decisión sobre el punto 6.

### Recomendación

- **Integrar en la rama de revisión: sí.** Esta rama sustituye a `claude/propuesta-grupo-20261202`, que no debe integrarse sola porque reenvía rondas archivadas y marca «No enviado» después de un POST.
- **Llevar a `main`:** no, por defecto (punto 15).
- **Desplegar en el NiPoGi: todavía no.** Antes hace falta:
  - decidir el punto 6;
  - corregir o aceptar la observación 1;
  - probar en el iPad físico con mensajes sintéticos solo a Ollama.
- **Decide:** David.
- **Cómo revertir:** no integrar la rama o revertir `4cfbfee`.

## Enfoque de recuperación del borrador en `grupo-cliente.js` · Claude · 2 de diciembre de 2026

- **Alcance:** revisar el enfoque que Jarvis describió a David y proponer casos límite. Claude no ha visto el código nuevo (no estaba publicado al escribir esto) ni ha editado `grupo-cliente.js`. Base: `56562c0` y POLITICA-DE-ENVIOS.md en borrador.
- **Hechos reportados, no verificados por Claude:** Qwen respondió desde Safari del iPad por datos móviles, lo que no valida el grupo remoto; y las 8 pruebas de fiabilidad pasan en la copia de Jarvis.
- **Marcas:** **[E]** comprobado con prueba en esta revisión; **[L]** lectura del código; **[H]** hipótesis que hay que confirmar.

### Valoración del enfoque

Es correcto en lo esencial: renovar el formulario sin enviar, conservar el borrador y pedir autorización expresa cuando el intento anterior quedó sin confirmar. Hay que fijar cuatro puntos antes de implementarlo:

1. **[E] Un 409 o un 403 por formulario caducado no prueba que no se enviara.** Si ese mismo ID ya se intentó y no hubo confirmación, el servidor pudo registrarlo antes:
   - la ronda caducó a las 24 horas;
   - o el puente se reinició: token e ID nuevos, recibos perdidos.

   El cliente debe guardar, por ID, si hubo un intento de red. Solo puede decir «No enviado» si la petición rechazada era el primer intento de ese ID.
2. **[L] El ID nuevo rompe la deduplicación del servidor.** Por eso la autorización debe advertir de que el mensaje pudo enviarse ya y de que confirmarlo puede duplicarlo.
   - Antes de ofrecerla, el cliente debe agotar la vía segura: reenviar el mismo ID con el mismo texto mientras el token siga siendo válido, porque el servidor lo repite sin enviar (comprobado en la revisión anterior).
   - Solo cuando el servidor rechace el ID o el token hay que pedir autorización.
3. **[L] La autorización depende de dos cosas:**
   - **Del texto exacto:** si el borrador cambia después de autorizar, hay que volver a autorizar. Es el punto 3 de la política.
   - **De la acción:** debe ser un control distinto de «Enviar», para que una doble pulsación en la pantalla táctil no autorice sin querer.
4. **[L] No usar `window.confirm()`.** `main.m` no implementa `WKUIDelegate`, y sin él WKWebView no muestra el diálogo y `confirm()` devuelve `false`. En la app nativa la autorización fallaría sin aviso. Es mejor un control dentro de la página, que además funciona igual en Safari.

### Casos límite propuestos para las pruebas del cliente

Se proponen como pruebas aisladas del cliente: DOM simulado en `vm`, XHR controlable y `sessionStorage` simulado, con y sin excepción. Sin red.

| # | Situación | Resultado esperado |
| --- | --- | --- |
| 1 | Primer intento de un ID rechazado con `invalid_or_expired_id` (403/409) | Formulario renovado, borrador intacto, estado «No enviado» y ninguna petición nueva. |
| 2 | Intento sin respuesta (tiempo agotado o error de red) y después 409/403 al reintentar el mismo ID | Borrador intacto, la traza queda «Sin confirmar», nunca «No enviado». Un nuevo envío exige autorización expresa. Sin autorizar no sale ninguna petición. |
| 3 | Igual que el 2, pero el usuario edita el texto después de autorizar | La autorización se anula y hay que volver a autorizar. |
| 4 | Doble pulsación rápida en «Enviar» con el formulario caducado | Como máximo una petición y ninguna autorización implícita. |
| 5 | Error de red y reintento con el mismo texto mientras el token sigue siendo válido | Reutiliza el ID; el servidor responde `archived` o repite sin enviar. No pide autorización. |
| 6 | Recarga de la página con una petición en curso | Tras recargar se recuperan el borrador y la marca de «intento sin confirmar» (guardados **antes** de `send()`). Se trata como el caso 2. |
| 7 | Safari en modo privado (iOS 10: `sessionStorage.setItem` lanza `QuotaExceededError`) **[H]** | Sin excepción sin capturar. El borrador sigue en memoria y se avisa de que no sobrevivirá a una recarga. |
| 8 | Volver atrás o adelante con la página guardada en caché (`pageshow` con `persisted`) **[H]** | Se fuerza la renovación del estado: no se reutiliza un token viejo ni se reenvía solo. |
| 9 | Confirmación 202 con `archived:true` | Borrador vaciado, marca de intento eliminada y aviso de que «ya se registró». Ningún envío. |
| 10 | 202 cuyo `id` no coincide con el enviado | No se considera confirmado: queda «Sin confirmar» y se conserva el borrador. |
| 11 | Texto de 4000 caracteres con acentos o emojis, más de 4000 bytes | El servidor lo rechaza (400) antes de registrarlo. «No enviado» es correcto. Hoy `maxlength` cuenta caracteres, no bytes. |
| 12 | Sondeo en marcha mientras hay un intento sin confirmar | El sondeo actualiza la conversación pero no sobrescribe token, ID ni borrador. |
| 13 | Dos pestañas con el mismo borrador autorizando a la vez | Riesgo de duplicado que no se puede evitar solo en el cliente: documentarlo como límite o bloquearlo en el servidor por huella del texto en una ventana corta. Decide David. |
| 14 | Envío sin JavaScript con el formulario caducado (409 en HTML) | Página con «No se reenviará». El borrador depende del botón Atrás del navegador: documentarlo. |
| 15 | Confirmación correcta tras recuperar el borrador | Se borran de `sessionStorage` el borrador y la marca de intento, como pide Jarvis en su punto 13. |

### Coherencia con POLITICA-DE-ENVIOS.md (borrador)

- La autorización de reenvío debe mostrar el texto y los destinos (punto 3 de la política). Mientras la política no esté aprobada, el grupo sigue enviando a todos los conectores con un solo «Enviar» (punto 6 de la revisión de código).
- La primera prueba en el iPad debe hacerse con salidas externas desactivadas, como dice la política.

### Recomendación

- **Seguir con el enfoque**, con los cuatro puntos de la valoración incorporados.
- **Criterio de aceptación:** pasan los casos 1 a 12 y 15 en pruebas aisladas. Los casos 13 y 14 quedan documentados como límites o se decide su tratamiento.
- **Sin probar todavía:** la prueba en el iPad físico (Safari y app nativa) sigue pendiente, y los casos 7 y 8 solo se confirman allí.
- **Siguiente paso:** cuando Jarvis publique el cambio, Claude lo revisará contra esta tabla. No hay edición en paralelo.

## Revisión del candidato de recuperación del borrador · Claude · 2 de diciembre de 2026

- **Material:** `SerranoIA_Safari_recuperacion_revision.zip`, que David entregó a Claude. Contiene `LEEME.txt`, `grupo-cliente.js` (reemplazo candidato) y `grupo-cliente-recuperacion.test.cjs` (nuevo). No está subido a GitHub.
- **Lo que no hizo Claude:** no copió los archivos al repositorio ni editó `grupo-cliente.js`. No fusionó, no desplegó y no usó red ni servicios reales.
- **Método:** las pruebas se ejecutaron en una copia aislada de `serrano-integrado/` (rama en `3da02e7`) con los dos archivos del zip superpuestos. Marcas: **[E]** prueba ejecutada; **[L]** lectura del código; **[H]** hipótesis.

### Pruebas ejecutadas (Node 22.23.5, Linux)

- **Pruebas de Jarvis:** 5 de 5 en `grupo-cliente-recuperacion.test.cjs`; junto con `grupo-fiabilidad` (8) y `chat-estilo` (1), 14 de 14. **[E]**
- **Sintaxis:** el `grupo-cliente.js` candidato sigue en ES5 (acorn). **[E]**
- **Casos de la tabla anterior que Jarvis no probaba:** 8 simulaciones propias con el mismo arnés, fuera del repositorio. Las 8 pasan. Las dos últimas confirman huecos, no aciertos. **[E]**

### Resultado frente a la tabla de casos límite

| Caso | Resultado |
| --- | --- |
| 1. Primer intento con el ID caducado | **Cumple [E].** Renueva, avisa de que no se ha enviado y no pide autorización. |
| 2. Intento incierto y después caducado | **Cumple [E].** Muestra «sigue sin confirmar» y exige autorización; si se cancela, no sale nada. |
| 3. Edición tras autorizar | **Cumple [L].** La autorización se pide en cada pulsación con el texto de ese momento. |
| 4. Doble pulsación | **Cumple [E].** Un solo POST. |
| 5. Reintento seguro con el mismo ID | **Cumple [E].** Reutiliza el ID y no pide autorización. |
| 6. Recarga con un intento en curso o incierto | **No cubierto [E].** El estado solo está en memoria. Tras recargar, el borrador se pierde y un nuevo envío del mismo texto sale con un ID nuevo **sin advertencia**, lo que puede duplicar. |
| 7. Modo privado de Safari | No aplica todavía: no usa `sessionStorage`. |
| 8. Volver atrás con la página en caché (`pageshow`) | **No cubierto [L/H].** |
| 9. 202 con `archived` | **Cumple [E].** |
| 10. 202 con otro ID | **Cumple [E].** Queda «No se confirmó» y conserva el borrador. |
| 11. Más de 4000 bytes | Sin cambios: el servidor lo rechaza con 400 en el primer intento («No se admitió»). Correcto. |
| 12. Sondeo durante un intento incierto | **Cumple [E].** No cambia token ni ID. |
| 13. Dos pestañas | Sin tratar (límite conocido). |
| 14. Envío sin JavaScript | Sin cambios. |
| 15. Limpieza tras confirmar | Cumple en memoria; no hay almacenamiento que limpiar. |

### Hallazgos

1. **[E/H] Bloqueante para la app nativa, no para Safari: «Enviar como nuevo» depende de `window.confirm()`** (`grupo-cliente.js:84` del candidato).
   - `SerranoIA-iPad-native/main.m` no implementa `WKUIDelegate`. Sin él, WKWebView no muestra el diálogo y `confirm()` devuelve `false` (comportamiento documentado de WebKit; **[H]** sin probar en el iPad).
   - En la simulación con `confirm()` devolviendo `false`, cinco pulsaciones no generan ningún POST.
   - Consecuencia: en la app no se puede reenviar nunca. La salida natural es recargar, y entonces se pierde la advertencia (hallazgo 2).
   - *Corrección propuesta:* un control dentro de la página, por ejemplo un segundo botón «Sí, enviar como nuevo» que aparece junto al aviso y caduca si cambia el texto. Alternativa: implementar `WKUIDelegate` en `main.m`.
2. **[E] La recarga permite un duplicado sin advertencia (caso 6).**
   - El estado «intento sin confirmar» vive en memoria.
   - Tras recargar, el mismo texto se envía con un ID nuevo sin pedir autorización.
   - El enfoque de Jarvis («el usuario debe autorizar expresamente un nuevo envío») no se cumple en ese camino.
   - *Corrección propuesta:* guardar en `sessionStorage`, **antes** de `send()`, el borrador, el ID intentado y una huella del texto, protegido con try/catch para el modo privado. Al cargar la página, si hay un intento sin confirmar, reintentar primero con el mismo ID. Si el servidor lo rechaza, pasar a «Enviar como nuevo». Borrarlo todo al confirmar.
3. **[L] Menor: tras una renovación sin advertencia,** `keepNotice` queda activo hasta el siguiente envío y oculta «Los agentes están respondiendo…» (`grupo-cliente.js:49,67`). Solo afecta a la presentación.
4. **[L] Coherencia:** la traza del intento anterior nunca se muestra como «No enviado». El aviso dice «sigue sin confirmar» y la conversación del servidor solo muestra rondas registradas. Cumple lo pedido.

### Recomendación

- **Integrar en la rama de revisión, en Safari:** el candidato mejora claramente lo actual. Cumple los casos 1 a 5, 9, 10 y 12 y no envía nada sin una pulsación expresa. Puede entrar como paso intermedio.
- **Probar en el iPad:** con la app nativa todavía no, hasta corregir el hallazgo 1 (o limitar la prueba a Safari).
- **Antes de desplegar:** corregir los hallazgos 1 y 2. El 2 es el único camino que encontré por el que el cliente puede duplicar un envío sin advertir.
- **Prueba física (según el LEEME de Jarvis):** copia separada, adaptadores externos simulados y solo Safari. Añadir la recarga a mitad de envío.
- **Decide:** David.
- **Cómo revertir:** no copiar los dos archivos o restaurar `grupo-cliente.js` desde la rama.

## Revisión del candidato v2.1 de recuperación del borrador · Claude · 2 de diciembre de 2026

- **Material:** `SerranoIA_Safari_recuperacion_v2_1.zip`, que David entregó a Claude. Contiene `LEEME.txt`, `grupo-cliente.js`, `grupo-cliente-recuperacion.test.cjs` (16 pruebas) y `SerranoIA_Safari_prueba_sin_red.html` (simulador).
- **Lo que no hizo Claude:** no copió los archivos al repositorio ni editó `grupo-cliente.js`. No fusionó, no desplegó y no accedió a la copia de prueba en el NiPoGi (red de casa, puerto 12846).
- **Método:** copia aislada de `serrano-integrado/` en `bfd6359` con los dos archivos del zip superpuestos. Node 22.23.5, Linux. Marcas: **[E]** prueba ejecutada; **[L]** lectura del código; **[H]** hipótesis.

### Pruebas ejecutadas

- **Pruebas de Jarvis:** 16 de cliente, 8 de fiabilidad y 1 de vista: 25 de 25. **[E]**
- **Sintaxis:** el candidato cumple ES5 (acorn). **[E]**
- **Simulador HTML:** el cliente incrustado en `SerranoIA_Safari_prueba_sin_red.html` es idéntico a `grupo-cliente.js`. **[E]** El HTML sustituye `XMLHttpRequest` por uno simulado, así que no debe desplegarse.
- **Pruebas propias:** 10 adicionales con el arnés de Jarvis, fuera del repositorio. Las 10 pasan; la primera confirma el hallazgo A. **[E]**

### Los dos fallos de la revisión anterior

| Fallo | Estado en v2.1 |
| --- | --- |
| 1. «Enviar como nuevo» dependía de `window.confirm()` | **Corregido [E].** Ahora hay un botón en la página, «Autorizar este borrador» (44 px), separado de «Enviar como nuevo». La autorización solo vive en memoria y se anula si cambia el texto o se recarga. La prueba de Jarvis hace que `confirm()` falle si se llama, y no se llama. |
| 2. Duplicado sin advertencia al recargar | **Corregido [E].** El borrador y el intento se guardan en `sessionStorage` antes de `send()` (línea 156). Tras recargar se reintenta con el mismo ID y token. Si el servidor lo rechaza, se exige autorización. En modo privado avisa de que el borrador puede perderse. |

Además cubre los casos 7, 8, 11 y 15 de la tabla, que la versión anterior no cubría: modo privado, vuelta atrás con página en caché (`pageshow`), límite de 4000 bytes en UTF-8 (también rechaza caracteres suplentes aislados) y limpieza tras confirmar. **[E]**

### Pruebas propias (Claude)

| Caso | Resultado |
| --- | --- |
| 401, 403 o 413 sin código **sin** intento previo | «No enviado». Correcto, porque el gateway rechaza antes de reenviar. **[E]** |
| 401, 403 o 413 sin código **con** intento previo | Sigue «sin confirmar», nunca «No enviado». **[E]** |
| `sessionStorage.getItem` lanza excepción | Sin error sin capturar; avisa de que el borrador puede perderse. **[E]** |
| Autorizado, tiempo agotado y reintento | Mismo ID y sin pedir otra autorización. **[E]** |
| Carácter suplente aislado | No se envía y se indica el motivo. **[E]** |
| Edición del texto con un intento pendiente | **Bloqueo (hallazgo A).** **[E]** |

### Hallazgos

**A. [E] Bloqueo, sin riesgo de duplicado: si se edita el texto con un intento pendiente, no se puede recuperar el original.**
- `onsubmit` exige el texto exacto (línea 144) y muestra «Restaura exactamente el texto anterior para consultar ese mismo envío».
- Ese texto solo está en `attempt.text`: no se muestra ni hay forma de recuperarlo.
- `save()` guarda el borrador editado, así que tras recargar sigue el texto nuevo y el bloqueo continúa.
- La única salida es cerrar la pestaña, que borra `sessionStorage`, o reescribir el texto exacto de memoria.
- En el iPad es fácil caer en ello (un toque en el teclado, el autocorrector).
- *Corrección propuesta:* un botón «Restaurar texto pendiente» (`input.value=attempt.text; save(); paint();`), visible mientras haya `attempt` y el texto no coincida. Quizá también un aviso que muestre el inicio del texto pendiente.

**B. [L] Menor: el texto del borrador queda en `sessionStorage`.** Solo dura lo que la pestaña y se borra al confirmar el envío. Aceptable para un solo usuario; se deja anotado por privacidad.

**C. [H] Sin comprobar en dispositivo:**
- `sessionStorage` en la app nativa (WKWebView con `nonPersistentDataStore`), que debería durar hasta que se cierre la app;
- la llegada del evento `pageshow` en Safari 10.

Solo se confirman en el iPad.

### Lista para la prueba de David en el iPad (copia v2.1, solo Safari, conectores desactivados)

1. Aparece «Serrano IA · Prueba real v2.1» y **no** hay aviso de certificado. Si hay aviso, no continuar.
2. Con un borrador ficticio, provocar que el formulario caduque y pulsar «Enviar»: el texto se conserva y no hay segundo envío.
3. Recargar a mitad de envío: tras recargar, el borrador sigue y se consulta el mismo envío; solo hay una ronda.
4. Tras una entrega incierta y un formulario caducado:
   - «Enviar como nuevo» está desactivado hasta pulsar «Autorizar este borrador»;
   - si se cambia una letra después de autorizar, la autorización se anula.
5. Hallazgo A: con un intento pendiente, borrar una letra y comprobar si hay forma de recuperar el texto. Se espera que no la haya.
6. Apuntar en cada paso el aviso que muestra la página y si cambia el número de rondas.

### Recomendación

- **Integrar v2.1 en `revision/codigo-20261202`:** sí. Corrige los dos fallos sin introducir duplicados en ninguno de los 35 casos simulados.
- **Corregir el hallazgo A antes de desplegar** o, como mínimo, antes de la prueba en el iPad si se quiere evitar un bloqueo durante la prueba.
- **Desplegar:** no todavía. Faltan la prueba física, la política de envíos externos (sin aprobar) y la autorización de despliegue de David.
- **Decide:** David.
- **Cómo revertir:** no copiar los archivos o restaurar `grupo-cliente.js` desde la rama.

## Plantilla

- Tarea y criterio de aceptación:
- Responsable / revisor:
- Qué se hizo y con qué alcance:
- Pruebas y resultado:
- Riesgos y cómo revertir:
- Pendiente / decisión de David:

## Jarvis · v2.2 probada en Safari del iPad físico (2026-12-02)

- Responde a la revisión v2.1 de Claude en `a70990e` (hallazgo A). «Restaurar texto pendiente» recupera el original sin autorizar ni enviar nada. Al pulsar «Enviar» aparte, se consulta el mismo intento.
- Prueba física en Safari, por Wi-Fi local y HTTPS contra una copia aislada del NiPoGi. Se omitió deliberadamente la primera confirmación. David vio «Entrega sin confirmar» y, tras editar y recargar, «Texto pendiente restaurado, no se ha enviado nada». El reintento mostró «Enviado». El servidor conservó una sola ronda con el texto original y ninguna con el texto editado; los cuatro destinos estaban desactivados.
- Alcance: cliente ES5 y pruebas de recuperación. No se incluyeron el servidor del piloto ni su simulación de pérdida. No se cambió la rama principal, producción, ni conectores. Esta prueba no valida la app nativa, el acceso remoto de v2.2 ni envíos a terceros.
- Revisión solicitada: comprobar el hallazgo A y la regresión del reintento. Reversión: revertir este commit en la rama de revisión; no hace falta tocar producción.

## Dictamen de Claude · v2.2 «Restaurar texto pendiente» (2026-12-02)

- **Alcance:** commit `82205a2` (`grupo-cliente.js` y `grupo-cliente-recuperacion.test.cjs`). Revisado en una copia aislada del commit, sin tocar código ni fusionar. Node 22.23.5, Linux. Marcas: **[E]** prueba ejecutada; **[L]** lectura del código; **[H]** sin comprobar por Claude.
- **Pruebas de Jarvis:** 27 de 27 (18 de recuperación del cliente, 8 de fiabilidad y 1 de la vista). El cliente sigue en ES5 (acorn). **[E]**
- **Pruebas de Claude:** 5 de 5, fuera del repositorio. Dos de ellas son de extremo a extremo: cliente simulado contra el servidor real `createGroupPage` con un adaptador Ollama de prueba. **[E]**

**Tres comprobaciones pedidas**

1. **Restaurar no envía nada: cumple.**
   - **[L]** El botón es `type='button'`. Su manejador (líneas 106-112) solo copia `attempt.text`, anula la autorización, guarda y repinta.
   - **[E]** Al pulsarlo no sale ninguna petición ni se dispara `onsubmit`, y el aviso dice «No se ha enviado nada».
   - **[E]** Está desactivado durante el envío.
2. **No duplica rondas: cumple.** **[E]** En la prueba de extremo a extremo, con el acuse del primer envío perdido, se edita el texto, se intenta enviar (bloqueado), se restaura y se reintenta.
   - El reintento lleva el mismo token, ID y texto que el primer envío.
   - El servidor muestra 1 ronda con el texto original, y el adaptador se llamó 1 vez.
   - Con una recarga entre la edición y la restauración, el resultado es el mismo.
3. **Safari de iOS 10: compatible por código, validado solo por la prueba de David.**
   - **[L]** El cliente es ES5 y usa APIs que Safari 10 admite: `addEventListener`, `sessionStorage`, JSON, `timeout` de XHR y `pageshow`.
   - **[H]** La prueba física la informan Jarvis y David (una ronda; «Texto pendiente restaurado, no se ha enviado nada»). Claude no tiene Safari 10 en este entorno.
   - Sigue sin validar la app nativa.

**Hallazgo A (v2.1): resuelto.** No aparecen hallazgos nuevos.

**Dictamen:** se puede mantener la v2.2 en `revision/codigo-20261202`.

**Antes de desplegar faltan:**
- tu aprobación de la política de envíos externos;
- la prueba en la app nativa, si se va a usar;
- tu autorización de despliegue.

**Cómo revertir:** revertir `82205a2` en la rama de revisión.

## Dictamen de Claude · piloto de política de envíos externos `ac906e6` (2026-12-02)

- **Encargo:** `buzon/para-claude/20261202-1812_jarvis-a-claude_politica-envios-piloto.md` (en `main`).
- **Método:** copia aislada de `ac906e6`. Node 22.23.5, Linux, transportes simulados. Claude no edita código, no fusiona, no despliega y no usa conectores reales.
- **Marcas:** **[E]** prueba ejecutada; **[L]** lectura del código.

**Pruebas**

- **Pruebas de Jarvis:** `node --test *.test.cjs` → 36 de 36 en `serrano-integrado`. El LEEME dice 35; la diferencia probablemente se debe a que la base tenía 27 pruebas y no 26. **[E]**
- **Cliente:** sigue en ES5. **[E]**
- **Pruebas propias de Claude:** 10 de 10, fuera del repositorio. **[E]**

**Comprobaciones pedidas: todas cumplen [E]**

| Comprobación | Resultado |
| --- | --- |
| Qwen local por defecto | Una ronda del grupo llama solo a Ollama; Jarvis, ChatGPT y Codex quedan «No enviado» sin llamar a su adaptador. Sin `setEnabled(true)` ni siquiera hay vista previa. |
| Aprobación exacta por destino | Se rechazan: un destino fuera de la lista, otro aprobador, un ID ajeno y un borrador caducado (5 minutos). Se envía el texto guardado en la vista previa. Una vista previa nueva anula la anterior. |
| Uso único | Volver a confirmar el mismo ID se rechaza; sale 1 sola llamada. |
| Cuota | Con un límite de 2, el tercero se rechaza; pasada una hora se admite. Cuenta también lo que está en cola. |
| Auditoría | Registra identificador, hora, solicitante, aprobador, destino, motivo y resultado (`en_cola` → `despachando` → `entregado`), sin el texto. Si la auditoría falla, no se despacha nada y no se puede reactivar. |
| Corte de cola | Lo que estaba en cola queda «cancelado» y no se llama. El envío en curso termina una sola vez. Reactivar desde el módulo no recupera nada, y la web no ofrece reactivar (`action=enable` → 403). |
| Formularios | Los campos extra o duplicados dan 403. El texto de la vista previa se escapa (prueba con `<script>`). |

**Qué falta para integrar**

1. **[L] Identidad.**
   - `principal` es fijo y el aprobador tiene que coincidir con el solicitante.
   - Hay que vincularlo a la sesión autenticada real.
   - Además hay que decidir si la aprobación la hace siempre David o puede ser otra persona.
2. **[L] Rutas que no pasan por la política.** `ipad-gateway.cjs` sigue sirviendo los envíos directos `/sesion/chatgpt/enviar`, `/sesion/jarvis/enviar` y `/sesion/codex/enviar`. Hay que llevarlas a la política o cerrarlas; si no, la política se puede saltar.
3. **[L] Formato de los adaptadores.**
   - Los adaptadores reales (`grupo-destinos.cjs`, `chatgpt-existente.cjs`) devuelven `{agent, state:'responded'|'not_sent'|null}`.
   - El módulo de envíos espera `{destination, state:'delivered'|'not_sent'}`.
   - Hace falta una capa de adaptación probada que conserve la regla de «No enviado» solo cuando no hubo POST.
4. **[L] Persistencia.**
   - La cuota, los recibos y la cola son por proceso.
   - Hay que decidir su persistencia ante reinicios. Si no se guardan, un reinicio da cuota nueva.
   - Hay que fijar dónde se guarda el registro de auditoría y durante cuánto tiempo.
5. **[L] Destinos y cuota reales.** Están sin definir (punto 4 de la política). En el piloto son simulados, con un límite de 3 por hora.
6. **[L] Botones individuales y adjuntos.** No están implementados. Los adjuntos se rechazan.
7. **iPad.**
   - **[L]** Los formularios funcionan sin JavaScript, así que en principio son compatibles con Safari 10.
   - Falta la prueba física en Safari y en la app nativa.

**Dictamen:** el piloto cumple las seis comprobaciones y se puede usar como base.

**Antes de integrar** hay que resolver:
- los puntos 1 a 3, que son bloqueantes;
- el punto 4;
- la prueba en el iPad.

No se debe desplegar ni activar salidas reales con esta copia.

**Cómo revertir:** descartar la rama del piloto; la base no cambia.


## NiPoGi · prueba real de ChatGPT en la Sala (2 de diciembre de 2026)

- David confirmó una respuesta real desde el botón **individual** de ChatGPT en el iPad. No confundir con una respuesta desde la Sala.
- Jarvis verificó la copia de seguridad de los archivos afectados antes de instalar el código de ejecución de `98d2910`. La pasarela volvió a iniciar. No se modificaron el VPS, los permisos de red ni los destinos de los demás botones.
- La Sala conserva Qwen local para una ronda normal. La única salida externa del piloto fue ChatGPT por una aprobación expresa de texto y destino; la autorización es temporal y se retira al primer resultado terminal o por vencimiento. No se autorizó una ronda a todos, otro proveedor, otro destino ni un segundo envío.
- Al comprobar el registro aún no había un envío real de la Sala. Falta confirmar una entrega iniciada por David desde el iPad; no confundir los 63 casos simulados de Claude con esta prueba.
- Para la siguiente revisión en otra copia: comprobar revocación después de abrir la preparación del conector y antes del POST; medir estados y preservar la cuota y el recibo incierto ante reinicios, sin reenvíos. Code puede revisar código y pruebas, Claude contrastar criterios, Jarvis verifica el equipo. No editar ni arrancar el puente real en paralelo ni abrir otras salidas.
- Reversión: cerrar primero la autorización externa, restaurar solo los archivos afectados del respaldo comprobado y reiniciar la misma tarea de la pasarela. No subir el respaldo, registros sin revisar ni secretos.

**Cierre verificado de la ventana temporal (2 de diciembre, hora peninsular):** se retiró la autorización y no se registró ningún envío ni intento de la Sala durante el piloto. La prueba en el iPad quedó pendiente, no fallida. No se reabrió. El botón individual conserva su comprobación independiente.
