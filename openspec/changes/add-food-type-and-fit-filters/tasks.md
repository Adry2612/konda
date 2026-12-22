# Tasks

## 1. Modelo y RPC

- [x] 1.1 Crear migración que defina `public.food_type` (sweet/savory/baking/sauce/bread/drink), añada `recipes.food_type` (anulable) e `recipes.is_fit boolean not null default false`, y verificar que `npm run typecheck` no la referencia aún.
- [x] 1.2 Redefinir `create_recipe(jsonb)` para leer `payload->>'foodType'` e `payload->>'isFit'` y guardarlos, replicando el patrón de `20261105150000_recipe_categories_and_ingredient_steps.sql`; verificar la firma con `supabase db lint` o revisión del SQL.
- [x] 1.3 Redefinir `list_recipes` con `food_filter public.food_type` y `fit_filter boolean`, filtrando por `r.food_type` y `r.is_fit`; verificar con una consulta de prueba.
- [x] 1.4 Reflejar los cambios de `create_recipe` y `list_recipes` en `supabase/hosted-setup.sql`; verificar que no haya diffs de firmas pendientes.

## 2. Esquemas y filtros

- [x] 2.1 Añadir `foodTypeSchema` (enum) y el campo `foodType`/`isFit` a `recipeDraftSchema` y `recipeFragmentSchema` en `lib/schemas/recipe.ts`; verificar con `npm run typecheck`.
- [x] 2.2 Añadir `FOOD_TYPES` y los campos `foodType` e `isFit` a `LibraryFilters` en `lib/recipes/filters.ts`, con `isFoodType`, parseo de `food`/`fit` y serialización en `filtersToParams`/`hasActiveFilters`; verificar con pruebas unitarias de `lib/recipes/filters`.
- [x] 2.3 Actualizar `listRecipes` en `lib/recipes/queries.ts` para enviar `food_filter`/`fit_filter`, y `DbRecipe`/`toSummary` para exponer `foodType` e `isFit`; verificar con las pruebas de `lib/recipes/queries`.

## 3. Guardado y extracción

- [x] 3.1 Incluir `foodType` e `isFit` en el payload de `create_recipe` de `app/(app)/recipes/new/actions.ts` y en `tests/e2e/helpers/seed.ts`; verificar con `npm run typecheck` y la seed E2E.
- [x] 3.2 Ajustar el prompt y el esquema de extracción para que el modelo devuelva `foodType` y `isFit` (señales fit/salud + contraste con macros), y normalizar los valores al enum; verificar con una prueba unitaria del esquema de extracción.

## 4. Barra de filtros y vista

- [x] 4.1 En `components/recipe-book/filters.tsx`, añadir la barra de botones entre el buscador y las portadas: grupo de momento del día (reutiliza `meal`), grupo de tipo de comida (`food`) y toggle fit (`fit`), quitando el `<Select>` de `meal_type`; verificar con `tests/unit/components/recipe-book-filters.test.tsx`.
- [x] 4.2 Renombrar la etiqueta de `meal_type` a «Momento del día» y añadir las etiquetas de `food` y `fit` en `messages/es.json` y `messages/en.json` manteniendo paridad; verificar con la prueba de paridad de catálogos.

## 5. Revisión y detalle

- [x] 5.1 Mostrar el tipo de comida y el indicador fit en `components/library/recipe-card.tsx` y en el detalle de la receta; verificar con `tests/unit/components/recipe-card.test.tsx`.
- [x] 5.2 Mostrar el tipo de comida y el indicador fit en `components/capture/recipe-review.tsx`; verificar con la prueba de componente de revisión.

## 6. Pruebas y verificación

- [x] 6.1 Añadir casos E2E en `tests/e2e/recipe-book.spec.ts` para filtrar por momento, tipo de comida y fit, y por combinación con la URL; ejecutar la spec.
- [x] 6.2 Ejecutar `npm run lint`, `npm run typecheck`, `npm run test` y `npm run build`; verificar que todo pasa.
- [ ] 6.3 Revisar visualmente la barra a 375, 768 y 1280 px sin scroll horizontal.

## Workflow follow-up

- Reconciliar la delta de `recipe-book` con `redesign-recipe-book-category-first` al archivar ambos cambios.
- Archivar el cambio tras la revisión visual y la ejecución completa de la verificación.
