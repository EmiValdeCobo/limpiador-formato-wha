# limpio. — Especificación de UI (handoff)

Herramienta de una sola pantalla: pegar un chat de WhatsApp, revisar el texto limpio y copiarlo.
Todo ocurre en el navegador. El chat vive solo en memoria: no se envía, no se guarda y no se registra.
Lo único persistente es la preferencia de tema (`localStorage["limpio-theme"]`).

Archivos: `app/globals.css` (tokens), `app/page.module.css` (componentes), `app/page.jsx`,
`app/ThemeSelector.jsx`, `app/layout.jsx` (script de tema), `lib/cleanWhatsAppText.js` (lógica).

## 1. Layout

```
┌ header ────────────────────────────────────────────────────────┐
│ limpio.  Quita fechas, horas y nombres…      [Sistema|Claro|Oscuro] │
│ Todo ocurre en tu navegador. El chat no se envía ni se guarda.  │
├ main (2 columnas, 1fr / 1fr, gap 24) ──────────────────────────┤
│ Chat original        N líneas │ Texto limpio   N líneas, M quitados │
│ ┌ textarea (surface) ───────┐ │ ┌ textarea (surface-sunken) ─┐  │
│ │ estado vacío: texto +     │ │ │                            │  │
│ │ [Pegar] Probar un ejemplo │ │ │                            │  │
│ └───────────────────────────┘ │ └────────────────────────────┘  │
│ ▸ Formatos admitidos   Borrar │ estado (aria-live) [Copiar resultado] │
└────────────────────────────────────────────────────────────────┘
```

- Escritorio (> 900 px): `.page` mide `100dvh` (mínimo 480 px) y es un grid `auto / minmax(0,1fr)`.
  Las áreas de texto ocupan el alto restante (mínimo 200 px) y tienen scroll propio, así que
  los botones siempre quedan a la vista. Ancho máximo del contenido: 1132 px.
- ≤ 900 px: una columna (entrada, salida). Cada área mide `max(200px, 35dvh)`.
  La barra de copiar (estado + "Copiar resultado") queda fija abajo, con `safe-area-inset-bottom`, y la página
  reserva 120 px de padding inferior para que no tape contenido. Mientras la entrada tiene foco,
  la barra vuelve al flujo normal para no quedar sobre el teclado.
- Comprobado sin scroll horizontal a 360×640 y 1350×600.

## 2. Tokens

Definidos solo en `app/globals.css`. Ningún color hardcodeado fuera de ahí (salvo los valores de `--bg`
repetidos para `meta theme-color`, que no puede leer variables CSS).

| Token | Claro | Oscuro | Uso |
|---|---|---|---|
| `--bg` | #F4F4F1 | #131517 | Fondo de página, barra móvil |
| `--surface` | #FFFFFF | #1B1E21 | Campo de entrada, botón secundario |
| `--surface-sunken` | #EAEAE5 | #222629 | Panel de salida, opción de tema activa |
| `--text` | #16181A | #E8E9E4 | Texto principal |
| `--text-muted` | #4A4F55 | #B4B8B2 | Subtítulo, contadores, ayuda |
| `--text-placeholder` | #5F646A | #9BA09A | Placeholder, texto del estado vacío |
| `--border` | #C9CAC4 | #31363A | Divisores |
| `--border-strong` | #7E827B | #6E7570 | Bordes de campos, secundario y selector de tema |
| `--accent` | #1D6B46 | #5FBF8E | Primario, foco, punto del logo, selección |
| `--accent-hover` | #175638 | #7ACFA2 | Hover del primario |
| `--on-accent` | #FFFFFF | #0C1A12 | Texto sobre acento |
| `--disabled-bg` / `--disabled-text` | #E2E3DE / #5F646A | #272B2E / #9BA09A | Único estilo de deshabilitado |
| `--danger` | #A3312A | #F2968F | Errores |

Contraste medido (claro / oscuro): texto secundario 7.5 / 9.1; placeholder sobre la entrada 5.97 / 6.29
y sobre la salida 4.95 / 5.73; texto sobre acento 6.47 / 7.96; deshabilitado 4.63 / 5.36;
error 6.29 / 8.31; `border-strong` ≥ 3.22 sobre cualquier superficie; acento (foco) 5.87 / 8.13.

Escalas:
- Espaciado (`--space-1…7`): 4, 8, 12, 16, 24, 32, 48 px.
- Tipografía: 13 / 14 / 16 / 28 px (`--font-size-sm…xl`), pesos 400 y 600, interlineado 1.5.
  IBM Plex Sans para todo; IBM Plex Mono solo en los ejemplos de formato. Las áreas de texto usan 16 px en móvil (sin zoom de iOS).
- Radio: 4 px. Sin sombras (el foco del área de texto usa un anillo de 1 px del acento, no una sombra).
- Movimiento: `--duration` 120 ms y `--easing` ease-out, solo en color, fondo, borde y opacidad. Se anula con `prefers-reduced-motion`.

## 3. Componentes y estados

**Botón** (mínimo 44 px de alto, 48 px en la barra móvil)
| Variante | Default | Hover | Active | Disabled |
|---|---|---|---|---|
| Primario (`.primary`) | accent / on-accent | accent-hover | opacidad .85 | disabled-bg / disabled-text |
| Secundario (`.secondary`) | surface, borde border-strong | borde text | opacidad .85 | igual |
| Texto (`.textButton`) | subrayado border-strong | subrayado currentColor | opacidad .85 | disabled-text sin subrayado |

Foco visible en todos: contorno de 2 px `--accent` separado 2 px.

**Área de texto**
- Vacía (entrada): sin placeholder; se superpone el estado vacío con "Pega aquí un chat copiado de WhatsApp. Se limpia al momento." y los botones "Pegar" y "Probar con un ejemplo". La superposición deja pasar los clics al campo.
- Vacía (salida): placeholder "Aquí aparecerá el texto sin fechas ni nombres."
- Con contenido: el contador de líneas aparece solo entonces ("1 línea" o "N líneas"), y en la salida se añade "M encabezados quitados".
- Foco: borde y anillo de 1 px `--accent`.
- Error: `aria-invalid="true"` pone el borde en `--danger` (el estilo existe, pero hoy ningún flujo lo activa).

**Selector de tema**: `fieldset` con leyenda oculta "Tema" y 3 radios (Sistema, Claro, Oscuro). Las flechas lo recorren y el lector anuncia la opción marcada. La opción activa va en negrita sobre `surface-sunken`.

**Mensaje de estado** (`aria-live="polite"`, junto al botón de copiar)
| Tono | Color | Casos |
|---|---|---|
| Éxito | text-muted | "Texto copiado.", "Chat borrado. Deshacer" |
| Aviso | text | Formato no reconocido, pegar no permitido |
| Error | danger + `role="alert"` | Falla al copiar |

## 4. Modo oscuro

- Tokens claros en `:root`. Oscuros en `@media (prefers-color-scheme: dark) { :root:not([data-theme="light"]) }` y en `:root[data-theme="dark"]`.
- Cada tema declara `color-scheme`, así que los scrollbars y controles nativos se adaptan.
- Un script en línea dentro de `<head>` lee `localStorage` (con `try/catch`) y pone `data-theme` antes del primer pintado. "Sistema" borra la clave.
- `meta theme-color` va con media query para cada esquema; al forzar un tema, ambas metas toman el `--bg` de ese tema.
- Revisado en oscuro: foco (acento 8.1:1), selección (acento / on-accent), deshabilitados, placeholder. El asa de redimensionar no existe: las áreas usan `resize: none` porque el layout ya les da el alto.

## 5. Interacciones y casos límite

| Situación | Comportamiento |
|---|---|
| Escribir o pegar | Limpia sola tras 150 ms de debounce |
| Ctrl/Cmd + Enter | Copia el resultado desde cualquier parte de la página |
| Copiar con éxito | El botón dice "Copiado" durante 2 s y se anuncia "Texto copiado." |
| Falla el portapapeles | "No se pudo copiar. Selecciona el texto y usa Ctrl+C." y se selecciona la salida |
| "Pegar" sin permiso o sin soporte | "Usa Ctrl+V dentro del cuadro." y foco en la entrada |
| Borrar | Vacía al instante y ofrece "Deshacer" durante 5 s; el texto anterior se guarda solo en memoria |
| Sin formato reconocido | La salida muestra el texto sin cambios y aparece el aviso "No encontramos fechas ni nombres de WhatsApp. Revisa los formatos admitidos." |
| 10 000 líneas o más | La limpieza tarda menos de 1 s (está en las pruebas) y cada panel tiene scroll propio |

La lógica tiene pruebas en `tests/cleanWhatsAppText.test.js` (`pnpm test`): mensajes multilínea, ":" dentro del mensaje, "a. m." y "p. m." con U+00A0 y U+202F, U+200E, `[14/3/24, 10:32:15]`, avisos del sistema, nombres con emoji, teléfonos y fechas sin año.
**Ojo:** "<Multimedia omitido>" se conserva como mensaje. Es el comportamiento anterior y está fijado en las pruebas.

## 6. Accesibilidad

- `lang="es"`. Cada campo tiene su `<label for>` y cada panel usa `aria-labelledby`.
- Orden de foco: tema → entrada → Pegar / Probar con un ejemplo → Formatos admitidos → Borrar → salida → Copiar resultado.
- Cumple WCAG 2.1 AA en contraste (ver la sección 2). Los objetivos táctiles miden 44 px o más.
- El botón de copiar declara `aria-keyshortcuts`.

## 7. Privacidad y red

- Sin analítica ni logs, y sin peticiones a terceros. `next/font` incrusta las fuentes en `/_next/static/media` durante el build.
- El service worker (`public/sw.js`, caché `limpio-v2`) solo guarda recursos propios.
