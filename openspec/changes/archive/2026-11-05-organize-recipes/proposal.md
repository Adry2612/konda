# Proposal

## Why

La biblioteca es una lista plana ordenada por fecha: con quince recetas ya no se encuentra nada por tipo de plato. Además, los ingredientes se guardan en el orden en que los devolvió el modelo, a veces en minúsculas y sin relación con los pasos, así que al cocinar hay que releer la receta entera para saber cuándo entra cada cosa. El recetario y la trazabilidad de ingredientes convierten la biblioteca en algo navegable y la receta en algo ejecutable.

## What Changes

- **Categoría de plato** en cada receta (arroces, pastas, carnes, pescados, verduras, legumbres, sopas y cremas, huevos, ensaladas, salsas, postres, desayunos, aperitivos, otros), asignada por la IA y corregible antes de guardar.
- **Recetario en la biblioteca**: filtro por categoría y agrupación por categorías cuando no hay búsqueda ni filtros, mostrando solo los grupos con recetas.
- **Relleno de las recetas existentes** con una clasificación aproximada a partir del título, la descripción y las etiquetas; las que no encajen quedan en «Otros».
- **Ingredientes en orden de aparición**, con la inicial en mayúscula y una referencia explícita al primer paso en el que se usan.
- **Revisión más útil**: selector de categoría y marca de «Paso N» por ingrediente antes de guardar.
- **Revisión compacta**: el título de la pantalla pasa a ser el nombre de la receta, la composición baja a dos columnas (vídeo y contenido), los ingredientes se colocan bajo los pasos en un bloque plegable si son muchos y se retira el bloque de origen.
- **Macros siempre estimados**: la extracción calcula macros a partir de los ingredientes cuando la fuente no los trae, marcados como estimación.
- **Filtro «Tipo de plato» renombrado a «Estilo»** para no confundirlo con la categoría nueva; el campo y sus valores no cambian.

Fuera de alcance: editar una receta ya guardada (la categoría y el paso se fijan al capturar), varias recetas por vídeo, vídeos largos y TikTok/Instagram.

## Capabilities

### New Capabilities

Ninguna.

### Modified Capabilities

- `recipe-library`: el listado se agrupa por categoría y se puede filtrar por ella; el detalle muestra el paso en el que entra cada ingrediente.
- `recipe-ingestion`: la extracción asigna una categoría, ordena los ingredientes por aparición, marca su primer paso y normaliza la inicial.

## Impact

- **Datos**: nuevo enum `dish_category`, columna `recipes.category` con índice, columna `recipe_ingredients.first_step`, y actualización de `create_recipe` y `list_recipes`. Migración con relleno aproximado; sin pérdida de datos.
- **Código**: `lib/schemas/recipe.ts`, `lib/recipes/{filters,queries}.ts`, `lib/ingredients/format.ts` (nuevo), `app/api/ai/extract`, `app/(app)/page.tsx`, `app/(app)/recipes/[id]/page.tsx`, `app/(app)/recipes/new/{actions,capture-flow}.tsx`, `components/library/*`, `messages/{es,en}.json`.
- **IA**: el esquema de `RecipeDraft` gana `category` y `firstStep` por ingrediente. Cambia el prompt; los modelos de la cadena siguen igual.
- **Compatibilidad**: las recetas antiguas reciben categoría aproximada y `first_step` nulo hasta que se recapturen o editen (fuera de alcance).
