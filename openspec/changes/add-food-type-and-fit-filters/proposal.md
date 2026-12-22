# Proposal

## Why

El recetario solo permite elegir categoría y ajustar tres selectores (comida/estilo/tiempo), y su selector de «tipo de comida» es en realidad el momento del día. La persona quiere una barra de botones directa para filtrar por momento del día y por la naturaleza del plato (dulce, salado, repostería…), y un apartado propio para recetas fit. Ninguno de esos dos conceptos existe hoy en el modelo.

## What Changes

- Nueva barra de botones de filtro entre el buscador y las portadas de categoría, con tres grupos: **momento del día**, **tipo de comida** y un toggle **fit**.
- Nuevo campo de clasificación `food_type` en la receta (tipo de comida), con vocabulario cerrado: dulce, salado, repostería, salsas, panadería y bebida. Se extrae en la captura, se muestra en la revisión y el detalle, y filtra en el recetario.
- Nuevo campo booleano `is_fit` en la receta. Se marca como fit cuando la fuente comunica una intención fit/saludable, contrastada con los macros.
- Renombrar la etiqueta de `meal_type` de «Tipo de comida» a «Momento del día» para liberar el nombre del nuevo campo.
- `create_recipe` y `list_recipes` admiten los nuevos campos y filtros; la URL del recetario gana los parámetros `food` y `fit`.

## Capabilities

### New Capabilities

Sin capacidades nuevas.

### Modified Capabilities

- `recipe-book`: añade la barra de botones de filtro (momento del día, tipo de comida y fit) sobre las portadas, manteniendo la persistencia en la URL.
- `recipe-library`: añade la clasificación `food_type` y el indicador fit a la receta, los muestra en tarjetas y detalle, y los expone como filtros combinables.
- `recipe-ingestion`: la extracción asigna `food_type` y determina `is_fit` a partir de las señales de la fuente y de los macros estimados.

## Impact

- **Modelo**: nueva columna `food_type` (enum) y `is_fit` (boolean) en `public.recipes`; nueva migración y actualización de `supabase/hosted-setup.sql`.
- **RPC**: `create_recipe` (payload `foodType`/`isFit`) y `list_recipes` (filtros `food_filter`/`fit_filter`).
- **Esquemas**: `lib/schemas/recipe.ts` (enum `foodType`, campo `isFit`).
- **Filtros**: `lib/recipes/filters.ts` (nuevos campos, parseo y serialización de `food` y `fit`).
- **Datos**: `lib/recipes/queries.ts` (columnas y argumentos del RPC).
- **Vista**: `components/recipe-book/filters.tsx` y `app/(app)/recetario/page.tsx`.
- **Revisión y detalle**: `components/capture/recipe-review.tsx`, `components/library/recipe-card.tsx` y pantalla de detalle.
- **Textos**: `messages/es.json` y `messages/en.json`.
- **Especs y pruebas**: deltas de `recipe-book`, `recipe-library` y `recipe-ingestion`; pruebas unitarias y E2E.
