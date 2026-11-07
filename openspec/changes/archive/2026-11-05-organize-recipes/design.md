# Design

## Context

Ver `proposal.md` - Why. El esquema actual tiene `recipes.dish_type` (`spoon`/`quick`/`gourmet`) y `meal_type`; ninguno sirve para arroces, pastas o carnes. `recipe_ingredients` ya guarda `position` (0-based), `normalized_name` y no tiene relación con los pasos. El listado usa la función `list_recipes`, que devuelve `setof recipes`, y el guardado pasa por `create_recipe(jsonb)`.

## Goals / Non-Goals

**Goals:**

- Añadir la categoría sin romper las recetas existentes ni las políticas RLS.
- Que el orden de ingredientes y el paso sean datos persistidos y verificables.
- Que la biblioteca siga siendo rápida y legible con grouping.

**Non-Goals:**

- Editar recetas guardadas (incluida la categoría).
- Reclasificar con IA las recetas antiguas; el relleno es heurístico.
- Cambiar `meal_type` o `dish_type`.

## Decisions

### 1. Enum de categoría y columna

Se añade el enum `public.dish_category` con `rice`, `pasta`, `meat`, `fish`, `vegetables`, `legumes`, `soups`, `eggs`, `salads`, `sauces`, `desserts`, `breakfast`, `appetizers`, `other`, y `recipes.category` de ese tipo, `not null default 'other'`, con índice `(user_id, category)`.

**Alternativas descartadas:** texto con `check` (más flexible, pero sin integridad en la base y con quebrados al añadir valores); reutilizar `tags` (las etiquetas son libres y hoy mezclan cocina, dieta y ocasión).

### 2. Relleno aproximado de las recetas existentes

La migración clasifica con `normalize_text(title || description || tags)` y una lista de palabras clave por categoría, de la más específica a la más genérica (ensalada antes que verduras, postre antes que desayuno). Todo lo que no encaje queda en `other`.

Es best-effort y se asume: la persona corrige la categoría al capturar nuevas recetas, y las antiguas mal clasificadas se pueden reasignar en una edición futura. Se documenta el resultado por categoría tras aplicar la migración.

### 3. Paso de uso por ingrediente

`ingredientSchema` gana `firstStep: z.number().int().min(1).nullable()`, que se persiste en `recipe_ingredients.first_step` (nullable, `check >= 1`). El prompt pide el número de paso en el que el ingrediente aparece por primera vez y el orden de la lista por esa aparición.

Al guardar, `saveRecipeDraft` descarta `firstStep` si supera `steps.length`. La comprobación va en el servidor, no solo en el modelo, porque un esquema válido no garantiza coherencia entre ingredientes y pasos. Se guarda 1-based para que coincida con lo que ve la persona; no se mezcla con `position`, que sigue 0-based.

**Alternativa descartada:** una tabla `ingredient_steps` (permite varios pasos por ingrediente, pero multiplica la complejidad y el caso mayoritario es un primer uso).

### 4. Mayúsculas

Un helper `capitalizeIngredientName` pone en mayúscula la primera letra sin tocar el resto. Se aplica al guardar y también al leer, para que las recetas antiguas se vean igual. No se usa `toLowerCase` del resto para no romper nombres propios.

### 5. Listado: filtro y agrupación

`list_recipes` gana `category_filter public.dish_category default null`. Como cambia la firma, la migración hace `drop function` y la recrea con el mismo `security invoker` y `grant`.

La biblioteca agrupa cuando **no** hay búsqueda ni filtro de categoría; los filtros de comida, estilo y tiempo siguen agrupando. Con búsqueda o categoría seleccionada, la cuadrícula es plana y se ordena por fecha. El orden de grupos es fijo (el de la lista de categorías) y solo se pintan los no vacíos.

**Alternativa descartada:** una página aparte de recetario. Duplica la navegación y separa el filtro del listado; agrupar en la misma vista mantiene todo en un sitio.

### 6. Revisión

La revisión gana un `select` de categoría (mismo listado, traducido) y muestra «Paso N» en cada ingrediente. No se añaden más campos editables para no convertir la revisión en un editor a medias.

### 7. Revisión en dos columnas

El encabezado de la página se mueve de `page.tsx` a `CaptureFlow` para que, en la fase de revisión, muestre el nombre del borrador y no «Nueva receta». La revisión usa una sola columna de contenido y, si hay vídeo, una columna lateral de 320 px para el Short o el vídeo a ancho completo cuando es horizontal. Se elimina la rejilla de tres columnas y el bloque de origen.

Los ingredientes pasan debajo de los pasos en un `<details>` nativo: abierto cuando hay 10 ingredientes o menos y plegado cuando la lista es mayor. Es accesible sin JavaScript y no añade estado. La categoría, el tiempo, la dificultad y los macros se agrupan en una fila compacta encima de los pasos.

### 8. Macros obligatorios en el borrador

`macros` deja de ser nullable en `recipeDraftSchema`: el modelo devuelve siempre el objeto con `estimated: true`, calculado a partir de los ingredientes cuando la fuente no trae cifras. Los valores individuales siguen siendo nullable para no inventar datos que no se pueden estimar. Las recetas antiguas con `macros` nulo se siguen mostrando igual porque el detalle ya contempla ese caso.

## Risks / Trade-offs

- **Relleno inexacto**: palabras clave confunden platos compuestos → se documentan los recuentos y la persona puede recapturar; la corrección de recetas guardadas queda como cambio futuro.
- **Enum rígido**: añadir una categoría exige migración → aceptable con una lista cerrada y estable.
- **Referencias de paso erróneas del modelo**: se validan contra el número de pasos y se muestran en la revisión antes de guardar.
- **Cambio de firma de `list_recipes`**: hay que desplegar app y migración juntas → es una app interna y la migración es aditiva; si la app antigua llama sin el parámetro, el default `null` mantiene el comportamiento.
- **Agrupación y pruebas e2e**: el listado cambia de estructura → se actualizan los selectores de la prueba de biblioteca.

## Migration Plan

1. Aplicar la migración al proyecto de Supabase (añade enum, columnas, relleno y recrea las funciones).
2. Comprobar recuentos por categoría y que ninguna receta queda sin categoría.
3. Desplegar la app y verificar creación, listado y detalle.
4. Reversión: las columnas y el enum se pueden eliminar si no se ha desplegado la app; una vez creadas recetas con categoría, revertir solo el código deja los datos intactos.
