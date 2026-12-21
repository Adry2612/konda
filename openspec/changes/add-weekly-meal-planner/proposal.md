# Proposal

## Why

Hoy la raíz de la aplicación es un listado cronológico con filtros, así que la pantalla principal duplica la función del recetario y no ayuda a decidir qué cocinar durante la semana. La persona necesita un punto de partida semanal —qué toca comer hoy y qué hay planificado— y un único lugar donde explorar la colección por tipo de plato, tiempo de comida y estilo.

## What Changes

- La raíz (`/`) pasa a ser **Inicio**: organizador semanal de comidas con navegación entre semanas y un bloque de recetas que prioriza el plan de hoy; si el día no tiene nada planificado, muestra las últimas recetas añadidas.
- El **recetario** (`/recetario`) absorbe el menú visual de filtros de la biblioteca —portadas por categoría de plato, tiempo de comida, estilo, tiempo máximo y búsqueda— y mantiene su agrupación por categoría con el índice navegable.
- El plan semanal se guarda por usuario en Supabase con RLS, en una tabla nueva de entradas con fecha, hueco de comida y receta guardada.
- Cada hueco de un día permite elegir una receta guardada desde un buscador accesible y quitarla; se admiten varias recetas por hueco.
- **BREAKING**: las vistas filtradas dejan de vivir en la raíz; los enlaces guardados como `/?category=…` ya no reproducen el listado filtrado, que pasa a `/recetario?…`.
- El enlace a pendientes con contador se traslada de la cabecera de Inicio a la del recetario.
- La navegación principal renombra «Biblioteca» a «Inicio» y mantiene Recetario, Despensa, Glosario y Ajustes.

## Capabilities

### New Capabilities

- `meal-planner`: planificación semanal por usuario con huecos de comida, asignación y retirada de recetas guardadas, navegación entre semanas y la vista de Inicio que prioriza el plan del día sobre las últimas recetas añadidas.

### Modified Capabilities

- `recipe-book`: el recetario pasa a ser el listado completo filtrable; incorpora el menú visual de filtros con portadas, la búsqueda y los filtros combinables reflejados en la URL, sin perder la agrupación ni el índice por categoría.
- `recipe-library`: el listado, la búsqueda y los filtros dejan de pertenecer a Inicio; se retira el requisito del menú visual de filtros de la biblioteca y se conserva lo relativo a tarjetas, detalle y persistencia.
- `interface-foundation`: la navegación principal llama Inicio a la raíz y conserva el estado activo, el teclado y la adaptación a pantallas pequeñas.
- `pending-recipes`: el acceso a la cola con contador se consulta desde la cabecera del recetario y ya no desde Inicio.

## Impact

- **Rutas**: `app/(app)/page.tsx` (Inicio), `app/(app)/recetario/page.tsx` (listado filtrable), componentes nuevos en `components/home/` y `components/meal-planner/`.
- **Datos**: migración nueva en `supabase/migrations/` con la tabla del plan, índices y políticas RLS por `auth.uid()`; consultas y Server Actions en `lib/meal-planner/`.
- **Recetas**: `lib/recipes/queries.ts` gana una lectura de recetas recientes con límite; los filtros de `lib/recipes/filters.ts` se reutilizan en el recetario.
- **Interfaz**: `components/app-shell/main-nav.tsx`, `messages/es.json` y `messages/en.json`, reutilización del menú de filtros desde `components/library/library-filters.tsx`.
- **Pruebas y documentación**: pruebas unitarias de la lógica de semanas y del plan, e2e de Inicio, recetario y accesibilidad; actualización de `docs/accessibility.md`, `docs/responsive.md` y nuevo `docs/meal-planner.md`.
