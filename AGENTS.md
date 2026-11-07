<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# Guía para agentes en Konda

## Estructura

- `app/`: rutas, Server Components, Server Actions y route handlers. Orquesta; no implementa presentación reutilizable.
- `components/<dominio>/`: solo presentación y composición. Puede importar hooks, `lib` y `types`.
- `hooks/<dominio>/use-*.ts`: estado, efectos, controladores y acciones de cliente. Puede importar `lib` y `types`; no importa `components`.
- `lib/<dominio>/`: lógica de dominio, acceso a datos y utilidades puras. No importa `components` ni `hooks`.
- `types/`: tipos compartidos sin runtime. Se puede importar desde cualquier capa.
- `messages/`: catálogos `es.json` y `en.json` de next-intl.
- El App Router vive en la raíz del repositorio, no dentro de `src/`.

## i18n

- `next-intl` con `useTranslations`. Prohibido el texto visible hardcodeado en componentes.
- Los hooks no traducen: devuelven códigos de error y datos. El componente mapea cada código a su clave de `messages/*.json`.
- Los catálogos `es.json` y `en.json` deben mantener las mismas claves.

## Sistema visual

- Los tokens están en `app/globals.css` dentro de `@theme`: `canvas`, `surface`, `raised`, `line`, `ink`, `ink-muted`, `accent`, `accent-deep`, `accent-soft`, `on-accent` y `accent-ink`; las familias son `font-sans`, `font-mono` y `font-display`; los radios son `control` y `card`.
- Prohibido usar hex, `rgb()`/`rgba()`, sombras difusas o degradados en `app/` y `components/`: usa los tokens. Las únicas excepciones documentadas son los temas del reproductor social y la pincelada del glosario en `globals.css`.
- La escala tipográfica real de la app es 9, 10, 11, 12, 14, 16, 18, 20, 24, 30, 36 y 48 px. El código nuevo reutiliza esos pasos; no se añaden pasos ni tokens `--text-fs-*`.
- **Precedencia visual**: en un refactor manda la apariencia actual. Estas reglas rigen estructura, nombres, estado, tipado e i18n; no autorizan a cambiar tamaños, colores, espaciados, radios ni jerarquía.
- `globals.css` solo contiene `@theme`, `@layer base` y las excepciones documentadas (temas del reproductor y pincelada del glosario).

## Estado y datos

- El estado de cliente vive en hooks; cuando debe compartirse entre componentes, se usa un store con `useSyncExternalStore`.
- Zustand no forma parte del stack actual y no se añade sin una decisión aparte.
- Supabase se accede con la sesión de cada persona y RLS por `auth.uid()`; la clave de IA del usuario vive solo en su navegador.

## Código limpio

- Guard clauses; sin `if` anidados innecesarios.
- Sin ternarios encadenados. `no-nested-ternary` es error en `hooks/**`, `types/**` y los cinco componentes refactorizados.
- Sin `any`; tipado fuerte y Zod en los bordes.
- Componentes con exportación nombrada. Las páginas y layouts de Next.js son la excepción obligatoria.
- Un componente presentacional no hace peticiones ni calcula estado de flujo; recibe props y emite acciones.

## Responsive

- Mobile-first con los breakpoints nativos de Tailwind. La verificación se hace a 375, 768 y 1280 px.
- Todo hijo directo de `flex` o `grid` que contenga texto lleva `min-w-0`; el texto potencialmente largo usa `break-words` o `truncate`.
- Los componentes que pueden vivir en una columna estrecha usan `@container` y variantes `@md:`. El texto de medida larga usa `max-w-prose`.
- Los controles interactivos tienen al menos 44 px (`min-h-11`); los botones solo-icono usan `size-11`.
- Sin scroll horizontal del documento: las tablas y listas densas refluyen a tarjetas.

## Pruebas y verificación

- Unitarias con Vitest y Testing Library; los hooks se prueban con `renderHook`.
- E2E con Playwright contra el proyecto de Supabase configurado en `.env.local`.
- Antes de cerrar un cambio: `npm run lint`, `npm run typecheck`, `npm run test` y `npm run build`.
