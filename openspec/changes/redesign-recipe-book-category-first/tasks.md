# Tasks

## 1. Panel inline

- [x] 1.1 Convertir `components/recipe-book/filters.tsx` en panel inline (sin `<dialog>`): buscador, rejilla de portadas, selectores y chips montados directamente; verificar con `npm run typecheck` y una prueba de componente.
- [x] 1.2 Mantener la navegación por URL (`filtersToParams`/`router.push`) y la limpieza de filtros; verificar con una prueba de componente que limpia y combina filtros.

## 2. Listado condicional

- [x] 2.1 En `app/(app)/recetario/page.tsx`, mostrar el panel siempre y listar solo cuando `hasActiveFilters` es cierto; verificar que sin filtros no se listan recetas.
- [x] 2.2 Sustituir el listado agrupado por una rejilla plana de `RecipeCard`; retirar `CategoryIndex` y `groupRecipesByCategory`; verificar con `npm run typecheck`.
- [x] 2.3 Distinguir el estado vacío «sin recetas» de «sin resultados»; verificar con `tests/e2e/recipe-book.spec.ts`.

## 3. Textos y pruebas

- [x] 3.1 Añadir/ajustar claves en `messages/es.json` y `messages/en.json` (aviso inicial, estados vacíos) manteniendo paridad; verificar con la prueba de paridad de catálogos.
- [x] 3.2 Actualizar `tests/e2e/recipe-book.spec.ts` al flujo selector-first (abrir, elegir categoría, buscar, limpiar, URL); ejecutar la spec.

## 4. Verificación

- [x] 4.1 Ejecutar `npm run lint`, `npm run typecheck`, `npm run test` y `npm run build`.
- [ ] 4.2 Revisar a 375, 768 y 1280 px sin scroll horizontal.

## Workflow follow-up

- Reconciliar la delta de `recipe-book` con `add-weekly-meal-planner` al archivar.
- Archivar el cambio tras la revisión visual.
