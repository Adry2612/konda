# Proposal

## Why

Los datos que la extracción guarda hoy no son fiables ni útiles para cocinar. El tiempo total suma lo que dé la IA (una receta de costillas mostró 200 minutos al contar marinados y reposos como trabajo), los ingredientes conservan el vocabulario del autor del vídeo («asado de tira» en lugar de costillas), las etiquetas libres añaden ruido, los macros se mezclan entre total y ración sin decirlo y la receta no indica para cuántas personas es, que es lo que permite escalar cantidades y comparar valores.

## What Changes

- **Tiempos separados**: tiempo activo (preparación + cocción) y **espera** aparte (marinados, reposos, fermentaciones). El total que se muestra es solo el activo, y la espera se indica como complemento. La revisión muestra el desglose y permite corregirlo.
- **Ingredientes en español de España**: el modelo normaliza regionalismos y un glosario determinista corrige los más comunes (palta → aguacate, choclo → maíz, asado de tira → costillas de ternera…). El nombre original se conserva en la nota del ingrediente cuando cambia.
- **Etiquetas básicas**: se sustituyen las etiquetas libres por tres datos fijos: **tipo de cocinado**, **tipo de comida** e **ingrediente principal**.
- **Comensales**: nueva cifra de raciones, obligatoria en el borrador, estimada cuando la fuente no la dice y editable en la revisión.
- **Macros por 100 g**: la extracción devuelve los macros por 100 g y el peso total estimado del plato; la interfaz permite ver **por 100 g, por ración o total**, siempre señalados como estimación.
- Las recetas guardadas antes del cambio siguen mostrándose; sus macros antiguos aparecen como «valores originales» sin selector.
- La **carta de menú con varios platos** queda fuera: se planteará en un cambio propio.

## Capabilities

### New Capabilities

Ninguna.

### Modified Capabilities

- `recipe-ingestion`: la normalización cambia (tiempos con espera, comensales, etiquetas fijas, macros por 100 g, nombres de España) y la revisión permite corregir tiempos y comensales.
- `recipe-library`: el detalle y las tarjetas muestran espera, comensales, etiquetas básicas y el selector de macros.

## Impact

- `lib/schemas/recipe.ts`: `waitMinutes`, `servings`, `servingsEstimated`, `cookingMethod`, `mainIngredient`, macros con base por 100 g y `totalGrams`.
- `lib/ai/gemini.ts`: reglas del prompt para tiempos, nombres de España, comensales y macros.
- Nuevo `lib/recipes/spanish-names.ts` (glosario) y `lib/recipes/macros.ts` (conversión por 100 g, ración y total).
- `lib/recipes/merge.ts`: fusión de los nuevos campos en vídeos largos.
- `app/(app)/recipes/new/capture-flow.tsx`: revisión con tiempos y comensales editables y selector de macros.
- `app/(app)/recipes/[id]/page.tsx` y `components/library/recipe-card.tsx`: nuevos datos.
- `app/(app)/recipes/new/actions.ts`, `lib/recipes/queries.ts`.
- Migración de base de datos: columnas `wait_minutes`, `servings`, `servings_estimated`, `cooking_method` y `main_ingredient`, y `create_recipe` actualizado; `hosted-setup.sql`.
- `messages/es.json` y `messages/en.json`; pruebas de esquema, glosario, macros y revisión.
