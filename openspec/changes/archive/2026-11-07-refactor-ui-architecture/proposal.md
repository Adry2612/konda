# Proposal

## Why

Konda ya tiene producto, pero no una base de UI: cinco componentes cliente concentran estado, peticiones, formato y presentación en archivos de 390–734 líneas, no existen fronteras para hooks ni tipos compartidos, el comportamiento responsive se resolvió caso por caso y no hay convenciones escritas que impidan que el problema crezca. Este cambio establece esa base antes de seguir añadiendo pantallas.

## What Changes

- **Convenciones escritas**: adaptar `AGENTS.md` al stack real de Konda (App Router en `app/`, `next-intl`, tokens `canvas/surface/raised/line/ink/accent`, sin `src/` y sin Zustand), conservando el bloque automático de Next.js. Incluye código limpio con guard clauses, prohibición de ternarios encadenados, Tailwind nativo, separación de responsabilidades, tipado fuerte e i18n con `next-intl`.
- **Fronteras de arquitectura**: crear `hooks/` para estado e interacción y `types/` para tipos compartidos; `components/` queda para UI presentacional y `lib/` para lógica de dominio y utilidades puras. No se mueven archivos que ya respetan esas fronteras.
- **Refactor de los cinco componentes más grandes**: extraer estado y efectos de `capture-flow`, `pairing-block`, `service-mode`, `social-video-player` y `pending-review` a hooks; mover tipos a `types/`; dividir la presentación en subcomponentes con una sola responsabilidad. El comportamiento y el aspecto visible no cambian.
- **Congelación visual del refactor**: no se migran tamaños, colores, espaciados ni radios. La apariencia actual es la fuente de verdad; `AGENTS.md` documenta la escala real de la app (9, 10, 11, 12, 14, 16, 18, 20, 24, 30, 36 y 48 px) y deja cualquier unificación tipográfica para un cambio propio con verificación visual.
- **Responsive real, sin rediseño**: auditar las 12 rutas a 375, 768 y 1280 px y corregir solo desbordamientos, solapes, controles fuera de alcance y bloques densos que no refluyen, conservando colores, familias, tamaños, radios y jerarquía. Usar container queries donde un componente puede vivir en una columna estrecha y mantener los objetivos táctiles de 44 px.
- **Pruebas de regresión**: unitarias para los hooks extraídos, una suite e2e que recorre las rutas en los tres anchos y una comprobación de que los estilos computados de las vistas refactorizadas no cambian.
- **Fuera de alcance**: rediseño visual, cambios de copy, nuevas funcionalidades, unificación o migración de la escala tipográfica, cualquier cambio de aspecto que no sea consecuencia directa de corregir un desbordamiento o solape, introducción de Zustand y cambios en la API de extracción o en la base de datos.

## Capabilities

### New Capabilities

Ninguna.

### Modified Capabilities

- `interface-foundation`: se añade el contrato responsive de todas las vistas y la congelación visual del refactor.

## Impact

- `AGENTS.md`: reglas adaptadas, con precedencia visual y escala real documentada, conservando el bloque de Next.js.
- `hooks/` y `types/`: directorios nuevos.
- `app/(app)/recipes/new/capture-flow.tsx`, `components/pairings/pairing-block.tsx`, `app/(cook)/recipes/[id]/cook/service-mode.tsx`, `components/recipe/social-video-player.tsx` y `app/(app)/recipes/pending/[id]/pending-review.tsx`: refactor sin cambio de comportamiento ni de aspecto.
- Rutas de `app/(app)` y `app/(cook)`: ajustes responsive puntuales sin rediseño.
- `tests/unit`, `tests/e2e/responsive.spec.ts` y `tests/e2e/visual-freeze.spec.ts`: cobertura nueva.
- Sin dependencias nuevas, sin migraciones y sin cambios en Supabase.
