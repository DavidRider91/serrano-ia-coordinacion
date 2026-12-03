# Guía de diseño «Liquid Glass» para Serrano IA en iPad con iOS 10.3.3

**Estado:** propuesta de Claude Code del 3 de diciembre de 2026, pendiente de que Jarvis la revise y de que David decida. No está integrada en `ipad-gateway` ni desplegada.
**Prototipo:** [`serranoia-principal.html`](serranoia-principal.html). Es un archivo estático con **datos de ejemplo**. No llama a la red y no guarda nada.

## 1. Plataforma de destino y límites

El iPad con iOS 10.3.3 es, previsiblemente, un iPad de 4.ª generación: A6X de 32 bits, 1 GB de RAM y viewport de 1024 × 768 px CSS. Su navegador es Safari 10.1 (WebKit 603). Si el modelo es otro, hay que revisar esta sección.

| Recurso | En iOS 10.3 | Decisión |
| --- | --- | --- |
| Variables CSS, flexbox, `-apple-system` | Sí | Se usan |
| `gap` en flexbox, `clamp()`, `inset`, `:focus-visible`, `prefers-color-scheme` | No | No se usan |
| `-webkit-backdrop-filter` | Sí, pero caro en A6X | Desactivado. Se activa con la clase `con-desenfoque` solo tras medirlo en el iPad |
| `100vh` | Incluye la barra de Safari | La altura sale de `window.innerHeight` |
| JavaScript | ES2015 parcial | Solo ES5 y DOM básico, como `herramientas/Serrano-Buzon.html` |
| `prefers-reduced-motion` | Sí (Safari 10.1) | Desactiva las transiciones |

## 2. Cómo se simula el cristal sin desenfoque

1. **Fondo estático:** degradados suaves en una capa fija (`.fondo`) que se pinta una sola vez y nunca se anima.
2. **Superficie de cristal (`.vidrio`):** degradado blanco del 84 % al 70 % de opacidad, borde de 1 px blanco al 75 % y brillo interior superior (`inset 0 1px 0`).
3. **Flotación (`.flotante`):** sombra de nivel 3, solo en los dos paneles grandes. Las burbujas no llevan sombra.
4. **Contenido legible:** las burbujas, el redactor y la tarjeta de autorización son opacos. El cristal se limita al marco y la navegación.
5. **Rendimiento:** solo se animan `transform` y `opacity`, en el cajón vertical. No se anima ninguna sombra ni ningún degradado.

## 3. Paleta

Los contrastes WCAG están calculados sobre el peor caso: el cristal al 70 % sobre el tono más oscuro del fondo, que da `#F0F4FA`.

| Token | Valor | Uso | Contraste |
| --- | --- | --- | --- |
| `--ink` | `#111827` | Texto principal | 16,1:1 |
| `--ink-2` | `#3F4856` | Texto secundario y metadatos | 8,4:1 |
| `--ink-3` | `#5B6472` | Marcadores de posición (≥ 15 px) | 5,4:1 |
| `--accent` | `#0B57D0` | Acciones y burbuja propia | 5,8:1 sobre cristal; blanco sobre acento 6,4:1 |
| `--ok` | `#0D6B37` | Estado conectado | 5,2:1 sobre su pastilla |
| `--warn-bg` / `--warn-line` / `--warn-ink` | `#FFF4DC` / `#D9930D` / `#4D3200` | Autorización y etiqueta «Prototipo» | 10,9:1 |
| `--danger` | `#B42318` | Descartar | 6,6:1 sobre blanco |
| Fondo | `#E4EDF8` → `#CCDCF0`, con toques `#DCD3F2` y `#CDEBE3` | Capa fija | — |

Todos los textos cumplen AA (≥ 4,5:1). No hay tema oscuro, porque iOS 10 no lo expone a la web. Si hiciera falta, iría como ajuste manual.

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

- **Horizontal (1024 px):** barra lateral flotante de 288 px (Grupo: Sala; Agentes: Qwen, Jarvis, ChatGPT, Codex y Claude; Ajustes al pie) junto al panel principal (barra superior, mensajes y redactor flotante).
- **Vertical (768 px):** la barra lateral se convierte en un cajón opaco con velo, que se abre con el botón de menú y se cierra al elegir o tocar fuera. El cajón es opaco a propósito: el cristal sobre texto vivo resta legibilidad.
- **Autorización de borradores:** es una tarjeta opaca de aviso con el texto exacto que saldrá y los botones «Autorizar este borrador» y «Descartar». Una decisión de seguridad nunca se muestra sobre cristal. En el prototipo solo cambia su texto local.
- **Accesibilidad:** `aria-current` en la conversación activa, `aria-live` en los mensajes y anillo de foco solo al usar el tabulador.

## 7. Integración propuesta (no hecha)

1. Jarvis compara la estructura con las vistas reales de `ipad-gateway` y decide qué se sustituye.
2. Se copian los tokens y las clases CSS. Los datos de ejemplo se sustituyen por los del gateway, sin cambiar rutas, la autenticación ni la lógica de autorización.
3. Se prueba en una copia aislada y luego en Safari del iPad físico: carga, giro, teclado en pantalla, desplazamiento y fluidez del cajón.
4. **Reversión:** el cambio es solo de presentación; basta restaurar las plantillas y la hoja de estilos anteriores.

## 8. Verificación

- **Hecho (Claude Code, 3 de diciembre de 2026):** comprobación de sintaxis del JS sin construcciones ES2015 ni CSS fuera de la tabla del punto 1, cálculo de contraste WCAG y capturas en Chromium a 1024 × 768 y 768 × 1024 (cajón, cambio de conversación y envío simulado), sin errores de consola. En vertical, el cajón translúcido dejaba ver el texto de debajo; se corrigió haciéndolo opaco.
- **Sin verificar:** Safari 10.1 real, rendimiento en el A6X, comportamiento del teclado en pantalla de iOS 10 con el redactor y la opción `con-desenfoque`. Chromium no reproduce WebKit 603.
