# Responsive

## Alcance

Se auditaron las rutas principales de la aplicación a 375, 768 y 1280 px:

- Inicio (`/`)
- Recetario (`/recetario`)
- Detalle de receta (`/recipes/[id]`)
- Captura (`/recipes/new`)
- Lista de pendientes (`/recipes/pending`)
- Revisión pendiente (`/recipes/pending/[id]`)
- Despensa (`/pantry`)
- Ajustes (`/settings`)
- Glosario (`/glossary`)
- Acceso (`/login`)
- Service Mode (`/recipes/[id]/cook`)

## Método

- Playwright fija el viewport a cada ancho y espera la hidratación antes de medir.
- No hay scroll horizontal cuando
  `document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1`.
- Cada ruta debe mostrar al menos una acción principal visible dentro de `main`.
- `tests/e2e/accessibility.spec.ts` ejecuta axe a 375 y 1280 px en las vistas con
  cambios de layout.

## Breakpoints

Se usan los breakpoints nativos de Tailwind:

| Nombre | Ancho |
| --- | --- |
| `sm` | 640 px |
| `md` | 768 px |
| `lg` | 1024 px |
| `xl` | 1280 px |

Los puntos de verificación del contrato son 375, 768 y 1280 px.

## Reglas de reflujo

- Mobile-first: la disposición base es de una columna y las columnas se añaden
  con `sm:`, `md:`, `lg:` y `xl:`.
- Todo hijo directo de `flex` o `grid` que contiene texto lleva `min-w-0`.
- El texto potencialmente largo usa `break-words` o `truncate` según el caso.
- El texto de medida larga usa `max-w-prose` para no estirarse a 1280 px.
- Los componentes que pueden vivir en una columna estrecha usan `@container` y
  variantes `@md:`; el bloque de maridaje es la referencia.
- Las listas densas y las tarjetas refluyen y envuelven; el documento nunca
  hace scroll horizontal.
- Los controles nuevos usan `min-h-11` (44 px) y los botones solo-icono `size-11`.
  Los controles existentes conservan su altura compacta para no alterar la
  apariencia acordada en la congelación visual; cualquier cambio de altura es una
  decisión de diseño aparte.

## Resultado de la auditoría

La suite `tests/e2e/responsive.spec.ts` recorre las rutas a los tres anchos y no
encontró desbordamiento horizontal ni rutas sin acción principal. Además se
revisaron los puntos de riesgo:

- **Armazón**: la navegación reduce sus etiquetas a iconos por debajo de `sm` y
  el encabezado no desborda a 320 ni 375 px.
- **Inicio y recetario**: la rejilla de tarjetas de las recetas recientes
  refluye; el título de la tarjeta lleva `min-w-0` y `break-words` para que un
  título largo se parta antes de empujar el tiempo de cocción. La cabecera del
  recetario agrupa «Filtrar», «Pendientes» y «Nueva receta» y envuelve los
  botones a 375 px.
- **Plan semanal**: la rejilla de días se apila a 375 px, pasa a dos columnas a
  768 px y a siete a 1280 px. Cada día y cada hueco usan `min-w-0` y
  `break-words`; la navegación entre semanas envuelve la botonera y no hay
  scroll horizontal en ninguno de los tres anchos.
- **Menú de filtros**: el diálogo limita su ancho al viewport, la rejilla de
  portadas pasa de 4 a 2 columnas y el contenido hace scroll vertical dentro del
  diálogo; no hay scroll horizontal a 375, 768 ni 1280 px. Se revisaron capturas
  con el menú abierto en los tres anchos y las portadas usan carga diferida.
- **Glosario**: las definiciones y los términos ya usan `break-words` y
  `max-w-prose`.
- **Detalle de receta**: el título ya usa `min-w-0` y `break-words`; el vídeo se
  fija solo a partir de `xl` y el contenido conserva una columna legible.
- **Captura y revisión pendiente**: las tarjetas y el texto de origen ya usan
  `min-w-0`, `break-words` y `max-w-prose`.
- **Despensa**: el formulario pasa de tres columnas a una y las filas de la lista
  envuelven sus acciones.
- **Ajustes**: las tarjetas usan una sola columna y mantienen el ancho máximo de
  lectura.
- **Service Mode**: la rejilla de paso y mise en place pasa a una columna por
  debajo de `lg`; los temporizadores no desbordan.

## Verificación

```bash
npx playwright test tests/e2e/responsive.spec.ts
npx playwright test tests/e2e/accessibility.spec.ts
```
