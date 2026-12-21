# Design

## Context

Ver proposal.md - Why. Hoy `/recetario` lista todas las recetas agrupadas (`groupRecipesByCategory` + `CategoryIndex`) y el panel de filtros vive en un `<dialog>` (`RecipeBookFilters`). Los filtros ya se combinan y se reflejan en la URL vía `filtersToParams`/`parseLibraryFilters`.

## Goals / Non-Goals

**Goals:**

- Selector de categoría + buscador + selectores como superficie inline del recetario.
- Lista plana solo cuando hay categoría o búsqueda activa.
- Reutilizar tokens, `Select`, `Button` y la lógica de filtros existente.

**Non-Goals:**

- Cambiar la lógica de filtrado/`listRecipes` (ya funciona).
- Seek del reproductor o cualquier cambio ajeno al recetario.

## Decisions

### Panel inline en lugar de modal

`RecipeBookFilters` deja de ser un `<dialog>`; su contenido (buscador, rejilla de portadas y selectores) se monta directamente en la superficie del recetario. Se conserva la navegación por URL con `usePathname`/`router.push`. Alternativa descartada: mantener el modal, que oculta la superficie principal que pide la persona.

### Ruta propia por categoría

Elegir una portada abre la ruta `app/(app)/recetario/[category]/page.tsx`, que lista solo las recetas de esa categoría con un enlace «volver». Así el selector desaparece al navegar y la URL es limpia y compartible. El buscador y los selectores, en cambio, filtran sobre `/recetario` vía `?q=`, `?meal=`, `?dish=` y `?max=`.

### Listado condicional con selector oculto

`recetario/page.tsx` muestra el selector solo cuando no hay filtros activos (`hasActiveFilters`); con búsqueda o filtro activo, oculta el selector y muestra el listado plano con un enlace «volver». La categoría no viaja por query: vive en la ruta.

### Lista plana sin agrupación

Se retira `groupRecipesByCategory` y `CategoryIndex`; los resultados se muestran en una rejilla de `RecipeCard`. El estado vacío distingue «sin recetas» (sin filtros) de «sin resultados» (con filtros).

### Reutilización del estado de filtros

`lib/recipes/filters.ts` no cambia: `LibraryFilters`, `parseLibraryFilters`, `filtersToParams` y `hasActiveFilters` siguen siendo la fuente de verdad del estado en la URL.

## Risks / Trade-offs

- [Conflicto con `add-weekly-meal-planner`] → su delta de `recipe-book` y sus tareas 3.2/3.6 quedan obsoletas; se reconcilian al archivar (ver nota en proposal.md).
- [Panel largo en móvil] → las portadas se disponen en rejilla (ya probada a 375 px) y no se introduce scroll horizontal.
- [Estado vacío confuso] → se distinguen «sin recetas» y «sin resultados» con textos propios.

## Migration Plan

1. Desplegar el código (sin migración de datos: no cambia el modelo).
2. Revisar visualmente a 375, 768 y 1280 px.
3. Al archivar, reconciliar con la delta de `recipe-book` de `add-weekly-meal-planner`.
