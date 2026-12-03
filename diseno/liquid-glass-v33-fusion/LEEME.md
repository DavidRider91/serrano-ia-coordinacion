# Liquid Glass v3.3: fusión de la v3.2 desplegada (Jarvis, `bd34aea`) y la v3.2 de Claude Code

Encargo de David (2026-12-03): comparar la versión de Jarvis con la de Claude Code y quedarse con lo mejor de cada una. La base es lo desplegado. Esta carpeta es una propuesta: no está desplegada. Integrarla corresponde a Jarvis, con la aprobación de David.

## Qué se toma de cada versión

**De Jarvis (`bd34aea`, la base, que conoce el marcado real de producción):**
- **Chats con desplazamiento propio:** Codex, ChatGPT y Jarvis ocupan el alto disponible. Sus clientes desplazan su propio contenedor (`#chat-lines`, `#conversation`), así que el desplazamiento interno es correcto.
- **Estado en la cabecera:** el estado de conexión va junto a «Portada», moviendo el nodo original. Los clientes lo siguen actualizando por su `id` o con `querySelector('.pill')`, y en la página solo hay un `.pill`.
- **Cabecera compacta:** `compactChat()` y `compactCodex()` retiran la cabecera duplicada y dejan la nota de privacidad bajo el formulario.
- **Marco más seguro:** solo se aplica en respuestas 2xx completas.

**De Claude Code (v3.2), lo que se veía mal en las fotos del iPad:**
- **Cromo duplicado oculto en las páginas nativas:** la barra «Serrano IA 2.0», «Volver», «Nuevo chat» y los títulos internos en Portada, Qwen, Historial, Herramientas y Conversaciones.
- **Subtítulo propio en cada pestaña**, en lugar de «Serrano IA» en todas.
- **Textos en español:** «Disponible» y «Desconectado» en la Portada, y Qwen en lugar de Ollama.
- **Sala en dos columnas dentro del cuadro:** `salaColumns()` solo envuelve el marcado existente. Los envíos externos tienen estilo, solo «Enviar» es azul y «Cortar envíos» está siempre visible.
- **Misma superficie en todas las pestañas:** tarjetas, etiquetas, listas, buscador y burbujas. Las propias van en azul y a la derecha.
- **`border-box` en el cuadro:** la Sala medía 2 px de más.

**Ajustes de la fusión:**
- **Un solo «Portada»:** se quita el «Volver» de la cabecera de Jarvis y ChatGPT, que llevaba al mismo sitio.
- **Mismo ancho para conversación y escritura:** la conversación y el campo de escribir usan el ancho completo, sin el máximo de 680 px, para que sus bordes coincidan.

**Portada como panel de mando** (añadido tras la foto del iPad, 2026-12-03):
- **Sin el rótulo «Conversaciones y herramientas»:** sigue disponible para los lectores de pantalla.
- **Tarjetas que llenan el cuadro:**
  - En horizontal, «Sala» grande junto a «Qwen»; debajo Jarvis, ChatGPT y Codex; y «Historial» a lo ancho.
  - En vertical, «Sala» arriba, cuatro tarjetas en dos columnas e «Historial» abajo.
- **Contenido de cada tarjeta:**
  - el mismo icono y color que en el menú lateral;
  - una línea de rol, como «Local · no sale del NiPoGi» o «API de OpenAI · con autorización»;
  - el estado con un punto verde (Disponible) o naranja (Desconectado).
- **Cómo se construye:** `homeTiles()` conserva cada enlace y su destino. Solo cambia el contenido visible de la tarjeta («Grupo trabajo Jarvis» pasa a «Sala», como en el menú). Un acceso desconocido se deja tal cual.
- **Contraste:** entre 5,5:1 y 9,4:1.
- **Capturas:** `capturas/portada-horizontal.png` y `capturas/portada-vertical.png`.

## v3.3.1: correcciones tras las fotos del iPad (2026-12-03, 23:00)

Las fotos de la v3.3 desplegada mostraron cuatro defectos. Solo cambia `liquid-glass.css`: se añade un bloque al final. El módulo `presentacion-sala.cjs` no cambia. El cambio está en [`cambios-v331-sobre-v33.diff`](cambios-v331-sobre-v33.diff).

- **«Historial» cortado en la Portada:**
  - Causa: el alto mínimo fijo de 736 px (992 px en vertical). Suponía una ventana de 768 px, pero Safari deja unos 672 px bajo sus barras en horizontal y unos 950 px en vertical. El arnés medía a 768 px y no lo detectó.
  - Ahora el cuadro mide el alto real de la ventana (`html`, `body` y `.app` al 100 %).
  - Las tarjetas de la Portada, el hilo de la Sala y el formulario de Qwen se escalonan por alto con `@media (max-height:…)`.
  - Por debajo de 740 px, Jarvis, ChatGPT y Codex llevan el icono junto al nombre, para que el rol no quede bajo el estado.
- **Burbujas propias con fondo cuadrado en Codex:** Safari 10 no recorta al borde redondeado el fondo de una caja `display:table`. Ahora son bloques ajustados a su contenido (`width:-webkit-fit-content`).
- **Estado de la cabecera con aspecto de botón:** «Desconectado» y «Acceso cerrado» parecían botones junto a «Portada». Ahora son una etiqueta discreta con punto, de 32 px de alto.
- **Avisos sin estilo:** «El envío de consultas está desactivado» (ChatGPT) y los errores de Codex van en una línea de aviso ámbar. Solo se muestran si tienen texto (`:not(:empty)`).
- **Línea azul bajo «Portada» en Codex:** aparece en una foto y no en la siguiente, y no sale de ninguna regla de la CSS. Se trata como algo pasajero; si vuelve a verse, hace falta el HTML de producción de esa zona.

**Comprobado en Chromium con datos de ejemplo:**
- Sin desplazamiento en Portada, Codex, ChatGPT, Sala, Qwen, Historial, Herramientas y Conversaciones a 1024×768, 1024×690, 1024×672, 1024×653, 768×1024, 768×954 y 768×928.
- En la Portada, ningún rol ni icono se solapa con su estado en esas siete medidas.
- Pruebas: 8/8 con la de Jarvis y 6/6 con `prueba-v33.cjs`. La CSS sigue sin variables, `vh`/`vw`, `calc`, `grid` ni `gap`.
- Capturas: `capturas/v331-ipad-1024x672.png` y `capturas/v331-ipad-768x954.png`.

**Límites:**
- Las alturas de 690, 672, 653, 954 y 928 px son estimaciones de lo que Safari deja según sus barras, no medidas en este iPad.
- Qwen y la Sala desplazan la ventana, no su hilo. Con muchos mensajes la página crece a propósito, como antes.

## v3.3.2: la Portada llena el cuadro (2026-12-03, 23:15)

La foto de la v3.3.1 desplegada mostraba la Portada entera, pero con unos 30–40 px vacíos bajo «Historial». Las alturas por tramos (740, 690 y 650 px) dejaban sin usar lo que sobraba dentro de cada tramo. El arreglo tiene dos partes:

- **Alturas por tramos de 8 px:** las tarjetas toman su altura del alto de la ventana en tramos de 8 px, entre 600 y 768 px en horizontal y entre 880 y 1024 px en vertical. Son valores literales con `@media (min-height:…)`, sin `calc`. Lo que sobra dentro de un tramo es como mucho 7 px.
- **Margen inferior igualado:** el margen bajo «Historial» se reduce en 10 px para igualar el de los lados, y esos 10 px pasan a las tarjetas.

Solo cambia `liquid-glass.css`, con un bloque añadido al final. El cambio está en [`cambios-v332-sobre-v331.diff`](cambios-v332-sobre-v331.diff).

**Comprobado en Chromium:**
- Margen bajo «Historial» de 21–27 px en horizontal y de 18–24 px en vertical, medido cada 5–6 px de alto de ventana.
- Sin desplazamiento ni solapes en esas medidas.
- Las ocho pestañas siguen sin desplazamiento a las siete alturas de referencia.
- Pruebas: 8/8 y 6/6.
- Capturas: `capturas/v332-portada-1024x640.png` y `capturas/v332-portada-768x954.png`.

## v3.3.3: Sala y Qwen llenan el cuadro (2026-12-03, 23:25)

Las fotos de la v3.3.2 en el iPad confirman las correcciones de la v3.3.1: burbujas redondeadas en Codex, estado discreto y avisos en ámbar en Codex y ChatGPT. En la Sala y en Qwen quedaba espacio vacío bajo el formulario.

Cambios:

- **Formulario al pie del cuadro:** el hilo de la Sala y el de Qwen crecen hasta bajar el formulario al pie del cuadro. Usan tramos de 8 px de alto de ventana, desde 640 px en horizontal y desde 880 px en vertical. Cada valor es el mayor que cabe sin desplazar la página, medido en Chromium.
- **Formularios compactos hasta 759 px:** el compacto de la Sala («Recibo» junto a su botón) y el de Qwen (adjunto junto a «Enviar a Qwen») pasan de 739 a 759 px. Así se corrige un desborde de 1 px en la Sala a 741 px.

Solo cambia `liquid-glass.css`. El cambio está en [`cambios-v333-sobre-v332.diff`](cambios-v333-sobre-v332.diff).

**Comprobado en Chromium:**

- **Medidas:** entre 600 y 770 px de alto en horizontal, cada 3 px, y entre 876 y 1024 px en vertical, cada 4 px.
- **Sin desplazamiento:** las ocho pestañas no se desplazan desde 640 px en horizontal ni desde 880 px en vertical.
- **Hueco bajo el formulario de la Sala:** 25 px en horizontal, igual que a los lados.
- **Desbordes por debajo de 640 px en horizontal y a 876 px en vertical:** ya existían en la v3.3.2. La v3.3.3 corrige además los de 741, 880 y 884 px.
- **Pruebas:** 8/8 y 6/6.
- **Capturas:** `capturas/v333-sala-qwen-1024x672.png` y `capturas/v333-sala-qwen-768x954.png`.

**Límite:** con muchos mensajes, Qwen y la Sala siguen creciendo y desplazan la ventana, como antes.

## v3.4: Portada en un solo cuadro (2026-12-03, 23:35)

Encargo de David, a partir de la foto de las 23:24: en la Portada, la barra lateral repetía los mismos destinos que las tarjetas. Ahora la Portada es un solo cuadro a todo el ancho. Las demás pestañas conservan la barra lateral.

**Cambios en `presentacion-sala.cjs`:**

- **Sin barra lateral en la Portada:** `frame()` no incluye la barra lateral, el velo ni el botón «Menú» cuando la ruta es `/`.
- **Título de marca:** la cabecera de la Portada pasa a «Serrano IA», con «NiPoGi · IA local» debajo, en lugar de «Portada». Es la marca que antes mostraba la barra lateral.
- **Tarjeta «Herramientas»:** `homeTiles()` la añade tras «Historial». Antes solo se llegaba a Herramientas desde la barra lateral. No se añade si la página ya tiene un enlace a `/herramientas`.
- **Claude no tiene tarjeta:** está apagado y no lleva a ninguna página. Sigue apareciendo como «Apagado» en la barra lateral de las demás pestañas.

**Cambios en `liquid-glass.css`:**

- **Distribución en horizontal:** Sala y Qwen; debajo Jarvis, ChatGPT y Codex; y en la última fila, «Historial» (dos tercios) y «Herramientas» (un tercio).
- **Distribución en vertical:** Sala; Qwen y Jarvis; ChatGPT y Codex; «Historial» y «Herramientas».
- **Alturas:** por tramos de 8 px de alto de ventana, como en la v3.3.2.

El cambio está en [`cambios-v34-sobre-v333.diff`](cambios-v34-sobre-v333.diff).

**Comprobado en Chromium:**

- Ni la Portada ni las demás pestañas se desplazan desde 640 px de alto en horizontal ni desde 880 px en vertical.
- Ningún texto de las tarjetas se solapa con su estado.
- Los iconos de «Historial» y «Herramientas» quedan alineados.
- `prueba-v33.cjs` sube a 7/7: la comprobación nueva cubre la Portada sin barra lateral, el título, la tarjeta «Herramientas» y que las demás pestañas mantienen la barra. Falla con la v3.3.3, como se espera.
- La prueba de Jarvis sigue en 8/8.
- Captura: `capturas/v34-portada-1024x672-768x954.png`.

## v3.5: ninguna pestaña muestra la barra lateral (2026-12-03, 23:45)

Encargo de David, tras la foto de Jarvis de las 23:33: al abrir un chat solo debe verse el chat. La Portada es ahora el único índice, y cada pestaña ocupa todo el ancho y vuelve con su botón «Portada».

**`presentacion-sala.cjs`:**
- `frame()` ya no incluye en ninguna página la barra lateral, el velo ni el botón «Menú». Todas llevan la clase `lg-sin-menu`.
- En la Sala, junto a «Escribir», se añade «Portada». Era la única pestaña que no tenía botón de vuelta.
- Se retiran `navigation()` y la lectura de `liquid-glass-nav.html`, que ya no se usan. El archivo se queda en la carpeta, pero el módulo no lo lee.

**`liquid-glass.css`:**
- El cuadro empieza a 16 px del borde izquierdo en todas las pestañas.
- Los valores de relleno del hilo de la Sala y de Qwen se han vuelto a medir con el ancho nuevo.

**Pruebas:**
- `prueba-respuestas.cjs` (la de Jarvis): su línea 30 comprobaba que existiera el botón «Menú», como señal de que la página salía enmarcada. Ahora comprueba la marca del marco nuevo, `<div class="app lg-app lg-sin-menu">`, y que «Menú» no aparezca. El resto de la prueba no cambia. Jarvis debe revisar este cambio.
- `prueba-v33.cjs`: comprueba que ninguna página lleva barra lateral, que ChatGPT y la Sala tienen «Portada» y que la Sala conserva «Escribir».
- Ambas pasan con la v3.5 (8/8 y 7/7) y fallan con la v3.4, como se espera.

**Comprobado en Chromium:** ninguna pestaña se desplaza a partir de 640 px de alto en horizontal y de 880 px en vertical, y en la Portada no hay solapes. Capturas: `capturas/v35-todas-1024x672.png` y `capturas/v35-todas-768x954.png`. Jarvis aparece sin marco en el arnés porque su vista de ejemplo no tiene `head`; en producción sí sale enmarcado.

El cambio respecto a la v3.4 está en [`cambios-v35-sobre-v34.diff`](cambios-v35-sobre-v34.diff).

## v3.6: Sala del mismo tamaño que las demás tarjetas (2026-12-03, 23:55)

**Por qué:** encargo de David a partir de la foto de las 23:48. La tarjeta grande de la Sala ocupaba demasiado espacio. David eligió mantenerla, pero del mismo tamaño que las demás, porque es el único acceso a la conversación en grupo y al corte «Cortar envíos externos y vaciar cola».

**Distribución de la Portada:**
- **Horizontal:** los cuatro chats (Qwen, Jarvis, ChatGPT y Codex) van en una fila. Debajo van Sala, Historial y Herramientas.
- **Vertical:** los chats van en dos filas de dos y debajo, en una fila, Sala, Historial y Herramientas.
- **Formato de las tarjetas:** todas tienen el mismo, con el icono arriba, el nombre, el rol y, en los chats, el estado.

**Archivos:**
- Solo cambia `liquid-glass.css`: el bloque de la v3.4 se sustituye por el de la v3.6, sin dejar reglas antiguas. El módulo no cambia.
- El cambio está en [`cambios-v36-sobre-v35.diff`](cambios-v36-sobre-v35.diff).

**Comprobado en Chromium:**
- No hay solapes ni desplazamiento en la Portada a ninguna altura de las probadas.
- El resto de pestañas sigue igual.
- Pruebas: 8/8 y 7/7.
- Captura: `capturas/v36-portada-1024x672-768x954.png`.

## v3.7: la Sala sale siempre con el marco Liquid Glass (2026-12-04, 00:15)

**Por qué:** en la foto de las 00:06, la Sala aparecía con el diseño antiguo: cabecera «Serrano IA 2.0», botones «Portada / Ollama local / Hablar con / Herramientas» y «Grupo trabajo Jarvis» dos veces. Es exactamente la envoltura nativa `section()` de `history-chat.cjs`. La página llegó al iPad sin pasar por `renderSala`, y `pageFor` no reconocía `/grupo-jarvis` como página nativa, así que `skinResponse` la dejaba tal cual.

**Causa probable, sin confirmar:** no sé por qué producción sirve ahora la Sala por la ruta nativa. A las 23:17 se veía con el marco. El cableado que llama a `renderSala` no está en este repositorio, así que Jarvis debe confirmarlo.

**Qué cambia, solo en `presentacion-sala.cjs`:**
- **`pageFor`:** con fuente nativa, reconoce `GET /grupo-jarvis`, `POST /grupo-jarvis` y `GET /grupo-jarvis/<32 hex>` (la revisión).
- **`decorateHtml`:** si la Sala llega con la envoltura nativa, quita la cabecera, la botonera y el `<h1>` antiguos. Monta la Sala igual que `renderSala`: título «Sala», «Escribir» y «Portada», y las dos columnas con «Envíos externos».
- **CSS de la envoltura nativa:** se descartan sus reglas, que añadían 28 px a la cabecera y 8 px al formulario. Se conservan los estilos del grupo, que empiezan en `.grupo-chat{`. Si no se pueden separar, se usa `lg-wide` como respaldo.
- **Sin doble marco:** una página ya enmarcada por `renderSala` no se toca.
- **Sin cambios en:** `liquid-glass.css`, la prueba de Jarvis y el `cliente.js` de la Sala, que se conserva.
- **Diff:** [`cambios-v37-sobre-v36.diff`](cambios-v37-sobre-v36.diff).

**Comprobado en Chromium**, con el arnés sirviendo la Sala desde la app nativa, con envíos externos activos:
- **Mismo resultado que `renderSala`:** las cajas miden y se colocan igual, píxel a píxel, a 1024×672.
- **Desplazamiento:** ninguno a 640, 672 y 760 de alto en horizontal, ni a 768×950. Siguen los desbordes ya aceptados: por debajo de 640 px en horizontal y a 768×876.
- **Pruebas:** `prueba-respuestas.cjs` 8/8 y `prueba-v33.cjs` 8/8. La comprobación nueva falla con el módulo de la v3.6, como se espera.
- **Capturas:** `capturas/v37-sala-ruta-nativa-1024x672.png` y `capturas/v37-sala-ruta-nativa-768x950.png`.

**Visto de paso, sin tocar:** la CSP de `section()` nativa termina en `base-uri 'none` sin la comilla final, así que el navegador ignora `base-uri`. Es código de Jarvis y queda anotado para él.

## v3.8: el formulario de la Sala ajustado a la tarjeta (2026-12-04, 00:30)

**Por qué:** en las fotos de las 00:20, la v3.7 ya aplicada, la Sala sale con el marco, pero el pie no queda ajustado. Medido en Chromium:
- **En horizontal, la tarjeta de la Sala y la de Qwen llega hasta el borde inferior de la pantalla.** Las reglas de relleno de la v3.3.3 se calcularon con el criterio «sin desplazamiento», que dejaba a la tarjeta comerse el margen inferior de 16 px. Portada y Codex sí lo conservan.
- **En el iPad, la Sala no tiene la columna «Envíos externos»:** el formulario ocupa todo el ancho. Sin esa columna, en vertical el formulario quedaba arriba con unos 415 px vacíos debajo.
- **Bajo el formulario quedaba más hueco que en los lados:** 24 px frente a 20 en horizontal, y 34 frente a 14 en vertical.

**Qué cambia, solo en `liquid-glass.css`:**
- **Reglas de relleno de la Sala y de Qwen:** se regeneran con el criterio «la tarjeta termina a 16 px del borde inferior y no hay desplazamiento». Son 113 reglas, que sustituyen a las 97 anteriores.
- **Sala sin «Envíos externos»:** reglas propias con `.lg-sala-conversacion:only-child`, una por tramo y orientación. Así un tramo bajo no anula, por especificidad, a una regla general de un tramo alto.
- **Hueco bajo el formulario:** `.grupo-chat{margin-bottom:-4px}` y, en vertical y sin externos, el formulario sin margen inferior. Queda igual que el margen lateral (21/15 px), con hasta 8 px más por los tramos.
- **Diff:** [`cambios-v38-sobre-v37.diff`](cambios-v38-sobre-v37.diff).

**Comprobado en Chromium**, con la Sala por la ruta nativa, con y sin envíos externos:
- **Sala sin externos:** la tarjeta termina a 16 px del borde y no hay desplazamiento en ninguna altura entre 600 y 768 (horizontal) ni entre 872 y 1024 (vertical).
- **Sala con externos y Qwen:** igual a partir de 648 y 656 px en horizontal, y en todo el vertical. Por debajo siguen los desbordes ya aceptados.
- **Resto de pestañas:** sin cambios.
- **Pruebas:** 8/8 y 8/8.
- **Captura:** `capturas/v38-sala-1024x672-768x950.png`.

**Pendiente de Jarvis:** la Sala del iPad no muestra «Envíos externos», y con ello tampoco «Cortar envíos externos y vaciar cola». Hay que confirmar si en la ruta nativa los envíos externos están desactivados a propósito o si falta `groupExternal`.

## Comprobaciones

Hechas por Claude Code en Chromium, con datos de ejemplo y sin red:

- **`prueba-respuestas.cjs` de Jarvis (`bd34aea`):** 8/8.
- **`prueba-v33.cjs`:** 6/6. Cubre las tarjetas de la Portada, los estados en español, la idempotencia, las reglas CSS prohibidas, la cabecera de chat sin «Volver» duplicado y que las columnas de la Sala no alteren los formularios. Falla con `bd34aea`, como se espera.
- **Sin desplazamiento a 1024×768 y 768×1024** (`scrollHeight`) en Portada, Qwen, Sala, ChatGPT, Codex, Historial, Herramientas y Conversaciones.
- **Codex en vivo con 24 mensajes:** el historial se desplaza dentro de su caja y abre al final.
- **CSS:** sin variables, `vh`/`vw`, `calc`, `grid` ni `gap`.

## Límites

- **No probado en el iPad:** ni en Safari 10.1, ni con el teclado abierto, ni en el iPad físico. El alto al 100 % y la columna flex con desplazamiento interno de Jarvis son el punto de mayor riesgo en WebKit 603.
- **Jarvis en el arnés:** se ve sin marco porque la vista candidata del repositorio no tiene `head` ni `body`; en producción sí los tiene. ChatGPT y Codex se probaron con las vistas del repositorio, Codex con la versión en vivo.
- **Rendimiento en el A6X:** sin medir.

## Archivos

- `sala-permanente-0312/`: los tres archivos completos. `liquid-glass-nav.html` es idéntico al de `bd34aea`.
- `cambios-sobre-bd34aea.diff`: lo que cambia respecto a lo desplegado.
- `capturas/`: todas las pestañas en las dos orientaciones, la Sala, Codex y, como referencia, `antes-bd34aea-horizontal.png`.

## Cómo revertir

Restaurar los dos archivos de `bd34aea`. Jarvis guardó copia de seguridad al desplegar.
