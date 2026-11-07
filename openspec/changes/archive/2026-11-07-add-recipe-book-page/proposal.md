# Proposal

## Why

La agrupación por categorías en la pantalla de inicio mezcla dos tareas distintas: ver las recetas recientes y explorar el recetario por tipo de plato. Al agrupar el feed, la lista deja de leerse como una cronología y las recetas se reparten en secciones que no siempre se quieren recorrer. Hace falta separar ambos usos.

## What Changes

- **Inicio vuelve a ser una lista plana** de recetas, ordenada por fecha de incorporación, sin secciones por categoría; conserva la búsqueda y los filtros actuales.
- **Nueva página «Recetario»** en `/recetario` con las 14 categorías y sus recetas, en el orden fijo del recetario y omitiendo las categorías vacías.
- **Nueva entrada de navegación** «Recetario» junto a Biblioteca, Despensa y Ajustes.
- **Índice de categorías** dentro del recetario para saltar a cada sección, con recuento de recetas.
- La agrupación por categorías se retira de la página de inicio; `groupRecipesByCategory` se reutiliza en el recetario.
- La categoría de una receta se sigue eligiendo en la revisión y filtrando desde la biblioteca.

## Capabilities

### New Capabilities

- `recipe-book`: página de exploración por tipo de plato, con las categorías en orden fijo, sus recetas y un índice navegable.

### Modified Capabilities

- `recipe-library`: el listado de inicio deja de agruparse por categoría y pasa a ser una lista plana; el filtro por categoría se mantiene.
- `interface-foundation`: la navegación persistente incorpora el acceso al recetario.

## Impact

- `app/(app)/page.tsx`: se retira la agrupación del feed.
- Nueva ruta `app/(app)/recetario/page.tsx` y componentes de índice/sección.
- `components/app-shell/main-nav.tsx`: nueva entrada.
- `components/library/*`: se extrae la tarjeta y el encabezado de sección para reutilizarlos.
- `lib/recipes/group.ts` se mantiene y se usa desde el recetario.
- `messages/es.json` y `messages/en.json`: navegación y textos del recetario.
- Pruebas de agrupación y de navegación; capturas a 375 px y 1280 px.
- Sin cambios de base de datos ni de la API de extracción.
