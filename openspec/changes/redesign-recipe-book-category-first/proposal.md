# Proposal

## Why

El recetario lista hoy todas las recetas agrupadas por categoría, de modo que para llegar a un tipo de plato hay que recorrer una página larga. La persona prefiere elegir primero el tipo de receta o buscar por texto, con el selector de categorías y los filtros como superficie principal.

## What Changes

- El recetario deja de listar todas las recetas por defecto.
- La superficie principal pasa a ser un panel de selección inline (portadas por categoría, buscador de texto y selectores de comida/estilo/tiempo), sin modal.
- Seleccionar una categoría o buscar muestra una lista plana de resultados, sin encabezados por categoría ni índice.
- Se retira el índice navegable de categorías y el listado agrupado.

## Capabilities

### New Capabilities

Sin capacidades nuevas.

### Modified Capabilities

- `recipe-book`: cambia la exploración por tipo de plato a un selector-first con lista plana, elimina el índice navegable y sustituye el menú de filtros por un panel inline.

## Impact

- **Vista**: `app/(app)/recetario/page.tsx`.
- **Componentes**: `components/recipe-book/filters.tsx` (modal → panel inline), `components/recipe-book/category-index.tsx` (se retira) y `lib/recipes/group.ts` (deja de usarse).
- **Textos**: `messages/es.json` y `messages/en.json`.
- **Especs y pruebas**: delta de `recipe-book`; `tests/e2e/recipe-book.spec.ts` y tests de componentes.

> Relación con `add-weekly-meal-planner` (en curso): su delta de `recipe-book` introduce el «menú de filtros» en modal. Este cambio lo sustituye por el panel inline; hay que reconciliar ambas deltas al archivar.
