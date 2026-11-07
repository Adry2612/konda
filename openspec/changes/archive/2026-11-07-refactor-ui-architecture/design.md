# Design

## Context

Ver `proposal.md` — Why. El punto de partida real:

- `app/` vive en la raíz; no hay `src/` ni `tailwind.config.*`. Tailwind v4 se configura en `app/globals.css` con `@theme`.
- Los tokens actuales son `canvas`, `surface`, `raised`, `line`, `ink`, `ink-muted`, `accent`, `accent-soft`, `on-accent` y `accent-ink`. Las fuentes son `font-sans`, `font-mono` y `font-display`.
- La i18n usa `next-intl` (`useTranslations`) con catálogos en `messages/es.json` y `messages/en.json`.
- No hay `hooks/` ni `types/`. El estado global existente usa stores con `useSyncExternalStore` (`lib/ai/credentials`, `lib/chef-modes/preference`).
- Los cinco componentes objetivo miden entre 390 y 734 líneas y mezclan estado, red, formato y JSX.
- `tests/unit/design-tokens.test.ts` ya prohíbe colores literales, sombras difusas y degradados en `app/` y `components/`.
- No hay Zustand instalado y no se añade en este cambio.

## Goals / Non-Goals

**Goals:**

- Dejar una frontera explícita y comprobable entre UI, hooks, dominio y tipos.
- Refactorizar los cinco componentes más grandes sin cambiar su comportamiento ni su aspecto visible.
- Mantener la apariencia actual como fuente de verdad y no cambiar tamaños, colores, espaciados ni radios durante el refactor.
- Corregir el responsive real de las rutas, no solo documentarlo, sin rediseñar.
- Escribir las convenciones en `AGENTS.md` de forma que un agente pueda aplicarlas sin adivinar.

**Non-Goals:**

- Unificar o migrar la escala tipográfica; se difiere a un cambio propio con verificación visual.
- Cambiar cualquier aspecto que no sea consecuencia directa de corregir un desbordamiento o solape.
- Introducir Zustand, un router nuevo o una librería de UI.
- Rediseñar pantallas o cambiar copy.
- Convertir `globals.css` en un sistema de clases: se mantienen las excepciones documentadas del reproductor y la pincelada del glosario.

## Decisions

### 1. Fronteras por responsabilidad, no por tipo de archivo

La regla queda así:

- `components/<dominio>/`: solo presentación y composición. Puede importar hooks, `lib` y `types`.
- `hooks/<dominio>/use-*.ts`: estado, efectos, controladores y acciones de cliente. Puede importar `lib` y `types`; no importa `components`.
- `lib/<dominio>/`: lógica de dominio, acceso a datos y utilidades puras. No importa `components` ni `hooks`.
- `types/`: tipos compartidos sin runtime. Puede importarse desde cualquier capa.
- `app/`: rutas, Server Components, Server Actions y handlers. Orquesta, no implementa presentación reutilizable.

Los hooks se agrupan por dominio (`hooks/capture/`, `hooks/pairings/`, `hooks/cooking/`, `hooks/media/`, `hooks/pending/`) para no crear un directorio plano de veinte archivos.

**Alternativas consideradas:** co-locar hooks dentro de cada carpeta de componente (válido, pero el usuario pidió una frontera explícita y `hooks/` facilita encontrarlos); mover todo a `src/` (rompe el App Router actual y multiplica imports sin beneficio inmediato).

### 2. Los hooks no traducen

Los hooks devuelven códigos de error y datos, no textos. La traducción se queda en el componente con `useTranslations`. Así los hooks se prueban sin `NextIntlClientProvider` y el copy sigue viviendo en `messages/*.json`.

Ejemplo de contrato: `useCaptureFlow` devuelve `error: { code: "invalid_url" }`; el componente mapea `capture.errors.invalidUrl`. Los códigos existentes se conservan para no cambiar los mensajes visibles.

**Alternativas consideradas:** pasar `t` al hook (acopla estado a i18n y complica las pruebas); devolver el texto ya traducido (duplica la fuente de verdad).

### 3. Un hook por componente grande, con acciones explícitas

| Componente | Hook | Tipos |
| --- | --- | --- |
| `capture-flow.tsx` | `hooks/capture/use-capture-flow.ts` | `types/capture.ts` |
| `pairing-block.tsx` | `hooks/pairings/use-pairing-block.ts` | `types/pairings-ui.ts` |
| `service-mode.tsx` | `hooks/cooking/use-service-mode.ts` | `types/service-mode.ts` |
| `social-video-player.tsx` | `hooks/media/use-video-player.ts` | `types/video-player.ts` |
| `pending-review.tsx` | `hooks/pending/use-pending-review.ts` | `types/pending-review.ts` |

Cada hook devuelve un objeto con `state` y `actions` (o campos planos cuando ya es el patrón del archivo) y no renderiza JSX. La presentación se parte en subcomponentes cuando un bloque supera ~120 líneas o tiene una responsabilidad clara (cabecera, lista, panel de estado, controles).

La lógica pura que hoy vive dentro del componente se mueve a `lib/<dominio>/`:
- `profileChips` y `formatDate` de pairing → `lib/pairings/presentation.ts`.
- `formatTime` del reproductor → `lib/media/format-time.ts`.
- El mapeo de etapas y progreso se queda en `lib/ai/handler.ts` y `lib/capture/`.

**Alternativas consideradas:** extraer un hook por cada `useState` (sobre-abstracción); dejar el componente y solo mover helpers (no resuelve el problema de estado y red).

### 4. Congelación visual, no migración tipográfica

La app usa hoy estos tamaños: 9, 10, 11, 12, 14, 16, 18, 20, 24, 30, 36 y 48 px. La escala de nueve pasos que se propuso en una primera versión (10, 12, 14, 16, 20, 24, 32, 48, 96) no los reproduce: obligaría a redondear 11→12 y 18→20, y a cambiar las alturas de línea asociadas. Eso altera el aspecto y contradice la prioridad visual de este cambio.

Por eso este cambio **no** añade tokens `--text-fs-*` ni migra utilidades tipográficas. `AGENTS.md` documenta la escala real y establece que:

- un refactor preserva el tamaño computado, la familia, el interletraje, la altura de línea y el color;
- el código nuevo reutiliza los tamaños existentes;
- cualquier unificación tipográfica es un cambio propio con verificación visual.

La comprobación se hace con `getComputedStyle` en e2e, no con una migración masiva.

**Alternativas consideradas:** definir tokens 1:1 con alturas de línea incluidas (posible, pero añade una migración grande y riesgo visual a un cambio que ya es amplio); imponer la escala de nueve pasos (cambia el look y viola la prioridad visual).

### 5. Responsive mobile-first con container queries

- Breakpoints: los nativos de Tailwind (`sm` 640, `md` 768, `lg` 1024, `xl` 1280). Los puntos de verificación del spec son 375, 768 y 1280.
- Regla de layout: todo hijo directo de `flex` o `grid` que contenga texto lleva `min-w-0`; todo texto potencialmente largo lleva `break-words` o `truncate` según el caso.
- Los bloques que pueden vivir en una columna estrecha (tarjetas de maridaje, botellas, tarjetas de receta, pasos) usan `@container` y variantes `@md:` en lugar de `md:` de viewport. `pairing-block` ya lo hace y sirve de referencia.
- Las tablas y listas densas se convierten en tarjetas apiladas por debajo de `md`. Solo se permite scroll horizontal dentro de una región con `role="region"` y etiqueta accesible, nunca en el documento.
- Los controles interactivos usan `min-h-11` (44 px) y los botones solo-icono `size-11`.
- El texto de medida larga usa `max-w-prose` para no estirarse en 1280 px.
- **Sin rediseño**: los arreglos responsive solo refluyen, envuelven texto y corrigen desbordamientos. Se conservan colores, familias, tamaños, radios y jerarquía; no se introducen patrones visuales nuevos.

**Alternativas consideradas:** usar solo media queries (no resuelve componentes en columnas estrechas); fijar un ancho máximo global (oculta el problema sin corregir el reflow); aprovechar el cambio para rediseñar (viola la prioridad visual).

### 6. `AGENTS.md` adaptado, con el bloque de Next.js intacto

Se conserva el bloque `<!-- BEGIN:nextjs-agent-rules -->` al principio y se añade debajo la guía adaptada:

- Estructura real: `app/`, `components/`, `hooks/`, `lib/`, `types/`, `messages/`.
- i18n con `next-intl`; prohibido texto visible hardcodeado.
- Tokens y fuentes reales; prohibido hex/rgba. El código nuevo reutiliza los tamaños existentes; no se añaden pasos tipográficos.
- **Precedencia visual**: en un refactor, la apariencia actual manda sobre este documento. Las reglas rigen estructura, nombres, estado, tipado e i18n; no autorizan a cambiar el look.
- `globals.css` solo contiene `@theme`, `@layer base` y las excepciones documentadas (temas del reproductor y pincelada del glosario).
- Estado: hooks y stores con `useSyncExternalStore`. Zustand no está instalado y no se añade sin una decisión aparte.
- Código limpio: guard clauses, sin `if` anidados, sin ternarios encadenados, sin `any`.
- Componentes con exportación nombrada; las páginas y layouts de Next.js son la excepción obligatoria.
- ESLint aplica `no-nested-ternary` a `hooks/**`, `types/**` y los cinco archivos refactorizados. El resto queda exento hasta su propio refactor.

**Alternativas consideradas:** copiar el archivo literal (describe `src/`, `useI18n`, `bone/ink` y Zustand, que no existen aquí y harían que un agente escribiera código incompatible); reescribir el archivo sin el bloque de Next.js (se regeneraría y ensuciaría el árbol).

### 7. Verificación

- Unitarias: `renderHook` para cada hook nuevo, con `fetch` mockeado donde aplique. Los tests actuales de componentes deben seguir pasando sin cambios de expectativas visibles.
- E2E: `tests/e2e/responsive.spec.ts` recorre las rutas principales a 375, 768 y 1280 px, comprueba `scrollWidth <= clientWidth` y visibilidad de la acción principal. Reutiliza `signIn` una vez por test para no agotar el límite de invitados.
- Congelación visual: `tests/e2e/visual-freeze.spec.ts` compara `font-size`, `line-height`, `color` y `font-family` con la línea base capturada antes del refactor.
- Accesibilidad: la suite axe existente se ejecuta también a 375 y 1280 px en las vistas con cambios de layout.
- `lint`, `typecheck`, `test` y `build` son obligatorios antes de archivar.

## Risks / Trade-offs

- **El refactor cambia comportamiento sin querer** → se hace un componente por tarea, se ejecutan sus tests antes y después, y no se mezcla con cambios de copy.
- **Extraer hooks con `fetch` y SSE rompe el orden de eventos** → los hooks conservan las mismas dependencias y `AbortController`; las pruebas existentes de captura y pending cubren el flujo.
- **Los hooks sin traducción obligan a mapear códigos** → se conserva la tabla de códigos actual y los tests de mensajes visibles.
- **La congelación visual impide limpiar la duplicación tipográfica ahora** → se documenta la escala real y se pospone la unificación a un cambio propio con pruebas de estilos computados.
- **Un ajuste responsive puede tentar a rediseñar** → las tareas exigen conservar tokens, tamaños y jerarquía; la suite de congelación visual lo comprueba.
- **Las container queries no cubren navegadores muy antiguos** → Konda ya usa Tailwind v4 y navegadores modernos; donde haga falta, se añade un fallback con media query.
- **La suite responsive puede ser lenta o inestable por el límite de invitados** → una sesión por test, rutas acotadas y espera de hidratación antes de medir.
- **`AGENTS.md` puede volver a desincronizarse** → las reglas se apoyan en tests (`design-tokens`) y ESLint, no solo en el documento.

## Migration Plan

Sin migración de datos ni de base de datos. El cambio se despliega con el código:

1. `AGENTS.md` y las reglas de precedencia primero, sin efecto visual.
2. Hooks y tipos por componente, con sus pruebas.
3. Ajustes responsive por ruta, solo reflow y sin rediseño.
4. Verificación completa y archivo del cambio.

La reversión consiste en restaurar los archivos anteriores; no hay estado persistido que deshacer.

## Open Questions

Ninguna que cambie el alcance. La migración tipográfica del resto de pantallas queda deliberadamente para un cambio posterior.
