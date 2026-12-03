# Guía de diseño «Liquid Glass» para Serrano IA en iPad con iOS 10.3.3

**Estado:** propuesta de Claude Code del 3 de diciembre de 2026, pendiente de que Jarvis la revise y de que David decida. No está integrada en `ipad-gateway` ni desplegada.
**Requisitos del proyecto:** se aplican los aprobados por David el 1 de diciembre de 2026, que están en la rama `claude/permiso-chatgpt-individual-20261202` (`SerranoIA-bridge-stage/REQUISITOS-ENTREGA-IPAD-2012.md` y `SerranoIA-iPad-native/requisitos-revision/Requisitos-y-aceptacion-iPad.md`). Prevalecen sobre lo que Safari 10 admita.
**Prototipo v3.1:** [`serranoia-principal.html`](serranoia-principal.html), la pantalla de la Sala. Es un archivo estático con **datos de ejemplo** y **sin JavaScript**. No llama a la red y no guarda nada. Los campos, las acciones y los estados reproducen `grupo-web.cjs` en `c902879`.

## 1. Plataforma de destino y límites

El iPad con iOS 10.3.3 es, previsiblemente, un iPad de 4.ª generación: A6X de 32 bits, 1 GB de RAM y viewport de 1024 × 768 px CSS. Su navegador es Safari 10.1 (WebKit 603). Si el modelo es otro, hay que revisar esta sección.

| Recurso | En iOS 10.3 | Decisión |
| --- | --- | --- |
| Flexbox con prefijo `-webkit-`, `-apple-system` | Sí | Se usan |
| Variables CSS, `vh/vw`, `grid`, `gap` | Las tres primeras sí; `gap` en flexbox, no | **No se usan**: lo prohíben los requisitos del proyecto. Los valores van escritos en px, % o colores literales |
| Viewport | — | `user-scalable=no` y metadatos de Apple, según los requisitos |
| `gap` en flexbox, `clamp()`, `inset`, `:focus-visible`, `prefers-color-scheme` | No | No se usan |
| `-webkit-backdrop-filter` | Sí, pero caro en A6X | Desactivado. Se activa con la clase `con-desenfoque` solo tras medirlo en el iPad |
| `100vh` | Incluye la barra de Safari | Desplazamiento normal del documento. `100vh` solo se usa para la barra lateral, que es correcta en el acceso a pantalla completa |
| JavaScript | Bloqueado por la CSP del gateway (`default-src 'none'`; `script-src 'self'` solo en el grupo) | Ninguno. Cajón con `:target` y acciones con formularios |
| CSS externo | Bloqueado (`style-src 'unsafe-inline'` sin `'self'`) | Todo el CSS va en `<style>` dentro de la página |
| `prefers-reduced-motion` | Sí (Safari 10.1) | Desactiva las transiciones |

## 2. Cómo se simula el cristal sin desenfoque

1. **Fondo estático y con color:** degradados amplios (azul, violeta, menta y melocotón) en una capa fija (`.fondo`) que se pinta una sola vez y nunca se anima. Sin color detrás, la transparencia no se percibe. Sin detalle fino, el texto no compite con el fondo.
2. **Superficie de cristal (`.vidrio`):** degradado blanco del 40 % al 26 % de opacidad, un reflejo diagonal estático en la esquina superior, borde de 1 px blanco al 60 %, brillo interior superior y un reflejo tenue en el borde inferior.
3. **Capas interiores translúcidas:** las burbujas y el elemento activo son blancos al 66 %, los botones de icono al 60 % y el redactor al 78 %, todos con brillo superior. La burbuja propia es un degradado azul opaco.
4. **Flotación (`.flotante`):** sombra de nivel 3, solo en los dos paneles grandes. Las burbujas no llevan sombra exterior.
5. **Excepciones opacas:** la tarjeta de autorización y el cajón en vertical, porque se superponen a texto vivo o piden una decisión de seguridad.
6. **Rendimiento:** solo se animan `transform` y `opacity`, en el cajón vertical. No se anima ninguna sombra ni ningún degradado.

## 3. Paleta

Los nombres de la tabla (`ink`, `accent`…) sirven solo para la guía: en el CSS cada valor está escrito literalmente. Los contrastes WCAG están calculados sobre el peor caso: la parte más fina del cristal (26 %) sobre los tonos más oscuros del fondo (`#8EAEE0` y `#B4A2EA`).

| Token | Valor | Uso | Contraste |
| --- | --- | --- | --- |
| `--ink` | `#111827` | Texto principal | 9,9:1 sobre cristal; 14,7:1 en burbujas |
| `--ink-2` | `#344050` | Texto secundario y metadatos | 5,9:1 sobre cristal; 8,7:1 en burbujas |
| `--ink-3` | `#5B6472` | Marcador de posición del redactor (≥ 15 px) | 5,3:1 |
| `--accent` | `#0B57D0` | Acciones y burbuja propia | 5,1:1 en botones de icono; blanco sobre la burbuja (`#1F64D6` → `#0B57D0`) ≥ 5,4:1 |
| `--ok` | `#0A5A2E` | Estado conectado | 6,5:1 sobre su pastilla |
| `--warn-bg` / `--warn-line` / `--warn-ink` | `#FFF4DC` / `#D9930D` / `#4D3200` | Autorización y etiqueta «Prototipo» | 10,9:1 |
| `--danger` | `#B42318` | Descartar | 6,6:1 sobre blanco |
| Fondo | `#B9CDEF` → `#8EAEE0`, con toques `#EEF3FC`, `#B4A2EA`, `#8CCFBE` y `#F6D7C3` | Capa fija | — |

Todos los textos cumplen AA (≥ 4,5:1). No se debe bajar la opacidad del cristal por debajo del 26 % sin recalcular `--ink-2`. No hay tema oscuro, porque iOS 10 no lo expone a la web. Si hiciera falta, iría como ajuste manual.

## 4. Tipografía

Se usa la pila `-apple-system, "Helvetica Neue"`. En iOS 9 o posterior, `-apple-system` carga San Francisco y elige automáticamente la variante Text o Display. Ningún texto sobre cristal usa un peso inferior a 400.

| Estilo | Tamaño / interlineado | Peso | Uso |
| --- | --- | --- | --- |
| Título de la app | 26/32 | 700 | «Serrano IA» |
| Título | 20/25 | 600 | Barra superior |
| Encabezado | 17/22 | 600–700 | Elementos de lista y tarjetas |
| Cuerpo | 17/24 | 400 | Mensajes y redactor |
| Secundario | 15/21 | 400 | Texto de tarjetas |
| Nota | 13/18 | 400–600 | Metadatos y secciones |
| Pie | 12/16 | 400–600 | Avisos mínimos |

## 5. Radios, espaciado y sombras

- **Radios:** 32 px en los paneles, 22 px en las tarjetas y los botones (44 px de alto), 20 px en las burbujas (6 px en la esquina de origen), 26 px en el redactor y 999 px en las pastillas.
- **Espaciado:** escala de 4 · 8 · 12 · 16 · 24 · 32 px. Los paneles se separan 16 px del borde y entre sí.
- **Objetivos táctiles:** al menos 44 × 44 px.
- **Sombras:** `sh-1 0 1px 2px / 8 %` en reposo, `sh-2 0 4px 12px / 10 %` en tarjetas, redactor y elemento activo, y `sh-3 0 12px 28px / 14 % + 0 2px 6px / 8 %` solo en los paneles flotantes.

## 6. Estructura y ergonomía

- **Horizontal (1024 px):** barra lateral flotante fija de 288 px y panel principal con desplazamiento normal del documento.
- **Barra lateral:**
  - Local: Qwen, con la etiqueta «Local».
  - Grupo: Sala.
  - Destinos con autorización: Jarvis, ChatGPT y Codex, con su estado.
  - Sin conexión: Claude, visible pero sin enlace y con la etiqueta «Apagado».
  - Al pie: Historial.
- **Vertical (768 px):** cajón opaco que se abre con `href="#menu"` (`:target`) y se cierra con el velo (`href="#"`). Sin JavaScript.
- **Hilo:** cada ronda muestra el mensaje propio y una respuesta por miembro con su etiqueta de estado («Ha respondido», «En cola», «Entrega sin confirmar», «No enviado», «Cancelado»). El texto del estado siempre está escrito; el color solo lo refuerza. La respuesta de cada destino aparece en la misma ronda.
- **Autorización por destino:** tarjeta opaca de aviso con el texto exacto una sola vez, la advertencia de que las aprobaciones son independientes y una tarjeta blanca por destino.
  - Sin autorizar: «Motivo breve, sin datos sensibles» y «Autorizar solo X».
  - Ya autorizado: estado, recibo y «Consultar entrega sin reenviar».
  - Al pie: «Cortar envíos externos y vaciar cola».
- **Redactor:** formulario `POST` al final del hilo. El botón de la barra lleva a `#redactor`. No es flotante fijo, para evitar los fallos de `position:fixed` con el teclado de iOS 10.
- **Accesibilidad:**
  - `aria-current` en la conversación activa y `aria-disabled` en Claude.
  - Etiquetas visibles en los campos y objetivos de 44 px.
  - Contornos de foco visibles, sin opacidad reducida en elementos con texto.

## 7. Correspondencia con el gateway e integración (no hecha)

**Alcance de esta fase, acordado con Jarvis:** solo el marco visual de la Sala. La portada (`shell()` y `homeShortcuts()`) y los chats individuales quedan para otra fase. Según Jarvis, la Sala activa del NiPoGi se genera desde su propio `startup.cjs`, que no está en este repositorio. La tabla se refiere a `grupo-web.cjs` en `c902879`, y Jarvis debe trasladarla a ese archivo.

**Formularios y JavaScript:** los del prototipo son de muestra. Se aplica el estilo a los formularios reales sin sustituirlos: botón de revisión de la ronda, token, identificador, aprobación y recibo por destino. Se conserva `grupo-cliente.js`, que recupera el borrador y actualiza las respuestas sin reenviar.

| Prototipo | Gateway (`c902879`) | Cambio |
| --- | --- | --- |
| `.vidrio` y `.fondo` | `grupo.css` y el CSS en línea de la página del grupo | Añadir el marco de cristal con valores literales, sin variables |
| `.lateral` e `.item` | `homeShortcuts()` y `navigation()` (`/destinos`) | **Otra fase.** En esta, la Sala conserva su navegación actual |
| `.turno`, `.msg` y `.estado` | `conversation()` en `grupo-web.cjs` (`grupo-turno`, `grupo-respuesta`, `grupo-etiqueta`) | Solo clases y orden. Las etiquetas salen de `memberView()` |
| `.revision` y `.destino` | `review()`, `check()` y `reviewRoundForm()` | Envolver cada `<section>` de destino en `.destino`. Mismos campos (`token`, `action`, `approvalId`, `reason`) |
| `.cortar` | `externalForm()` (`action=stop`) | Solo estilo |
| `.redactor` | `sendForm()` (`grupo-form`, `message`) | Solo estilo. Conservar `id` y `name` |

1. Jarvis aplica a la Sala las filas `.vidrio`, `.turno`, `.revision`, `.destino`, `.cortar` y `.redactor` en una **copia aislada** del gateway, sin cambiar rutas, la autenticación, la CSP, los puentes ni la lógica de autorización. Las pruebas existentes del grupo deben seguir pasando.
2. Después se prueba en el iPad físico con la lista del punto 9.
3. **Reversión:** solo cambian cadenas de presentación; basta restaurar las anteriores.

## 8. Verificación

- **v1 y v2 (Claude Code, 3 de diciembre de 2026):** capturas en Chromium, contraste AA y cristal más transparente a petición de David.
- **v3 (Claude Code, 3 de diciembre de 2026):**
  - Servido desde 127.0.0.1 con la CSP del gateway: cero scripts y ningún error de consola ni de CSP en Chromium a 1024 × 768 y 768 × 1024.
  - El cajón se abre con `#menu` y se cierra con el velo. En desplazamiento real, el fondo y la barra lateral se mantienen.
  - Contraste recalculado: etiquetas de estado de 5,2:1 a 7,3:1; borde de los campos 3,6:1.
  - La fila de Claude con opacidad reducida daba 2,3:1; se corrigió quitando la opacidad.
- **v3.1 (Claude Code, 3 de diciembre de 2026), tras la revisión de Jarvis:**
  - Sin variables CSS, `vh` ni `calc()`; se añade `user-scalable=no`.
  - La altura mínima del panel es de 736 px en horizontal y 992 px en vertical, la del viewport del iPad 4 menos los márgenes.
  - Con la CSP del gateway, cero scripts y ningún error en las dos orientaciones. El cajón funciona y el aspecto no cambia respecto al v3.
- **Sin verificar:** Safari 10.1 real, rendimiento en el A6X, teclado de iOS 10 y el flujo real de autorización. Chromium no reproduce WebKit 603.

## 9. Lista de comprobación en el iPad físico

1. Abrir la Sala desde el icono de pantalla completa. El fondo y los paneles se ven sin cortes.
2. Girar el iPad en las dos direcciones. En vertical aparece el botón de menú; el cajón se abre, se cierra con el velo y no deja texto visible a través.
3. Desplazar un hilo largo: va fluido y sin saltos de la barra lateral.
4. Escribir en «Escribe al grupo…» y en un «Motivo». El teclado no tapa el campo activo y la página no queda desplazada al cerrarlo.
5. Autorizar un solo destino con el texto exacto. Solo cambia ese destino, aparece su recibo y «Consultar entrega sin reenviar» no reenvía.
6. La respuesta llega a la misma ronda con «Ha respondido». Claude se ve apagado y no se puede tocar.
7. Anotar cualquier lentitud al girar o al abrir el cajón, y probar `con-desenfoque` solo si todo lo anterior va fluido.
