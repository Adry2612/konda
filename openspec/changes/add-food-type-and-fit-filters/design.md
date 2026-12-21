# Design

## Context

El recetario hoy monta, en `components/recipe-book/filters.tsx`, el buscador, las portadas de categoría y tres `<Select>`: `meal_type` (etiquetado «Tipo de comida»), `dish_type` («Estilo») y tiempo máximo. `meal_type` es en realidad el momento del día (desayuno/almuerzo/cena/tentempié), pero su etiqueta ocupa el nombre «tipo de comida». `dish_type` es el estilo (cuchara/rápido/gourmet). No existe una clasificación dulce/salado/repostería ni el concepto de receta fit.

La persistencia pasa por `create_recipe(jsonb)` y `list_recipes(...)` en `supabase/migrations/*` (replicados en `supabase/hosted-setup.sql`); los filtros viajan en la URL vía `lib/recipes/filters.ts`. Las etiquetas (`tags`) ya son un vocabulario cerrado en `lib/recipes/tags.ts`, pero el spec las define como «no seleccionables»: no sirven como filtro.

## Goals / Non-Goals

**Goals:**

- Una barra de botones (chips) entre el buscador y las portadas, con momento del día, tipo de comida y un toggle fit, sin tocar el modelo visual.
- Un campo `food_type` de vocabulario cerrado, extraído y persistido, y un indicador booleano `is_fit`.
- Filtros combinables y persistentes en la URL (`food`, `fit`; `meal` ya existe).
- Compatibilidad con recetas antiguas (campos anulables, sin migración destructiva).

**Non-Goals:**

- Hacer editables `food_type` o `is_fit` en la revisión (se muestran como texto, igual que el resto de la clasificación básica; la categoría ya es el único dato corregible).
- Convertir `fit` en etiqueta ni generalizar un filtro por etiquetas/dietas.
- Cambiar `dish_type` (estilo) ni la agrupación por categoría (eso lo cubre `redesign-recipe-book-category-first`).

## Decisions

### `food_type` como enum propio, no etiqueta ni reutilización de `dish_type`

`food_type` es una clasificación de primer nivel (dulce/salado), no un atributo dietético. Reutilizar `dish_type` (cuchara/rápido/gourmet) perdería la dimensión de estilo; usar `tags` la haría «no seleccionable» por spec. Se crea un enum `public.food_type` y una columna anulable `food_type` (nulo = sin clasificar), igual que `cooking_method`.

Vocabulario propuesto (cerrado, ampliable):

| Valor      | Etiqueta   |
| ---------- | ---------- |
| `sweet`    | Dulce      |
| `savory`   | Salado     |
| `baking`   | Repostería |
| `sauce`    | Salsas     |
| `bread`    | Panadería  |
| `drink`    | Bebida     |

### Renombrar `meal_type` a «momento del día»

`meal_type` se etiqueta hoy «Tipo de comida». Para liberar ese nombre para `food_type`, la etiqueta de `meal_type` pasa a «Momento del día» en `messages/*.json` (paridad es/en). Es un cambio de texto, no de modelo: la clave `meal.` de `library` y `mealType.` de `recipe` conservan sus valores; solo cambia `filters.mealLabel`.

### `is_fit` como booleano, no etiqueta

`fit` debe ser un filtro con su propio apartado; el spec define las etiquetas como «visibles y no interactivas», así que no puede ser un `tag`. Se usa una columna `is_fit boolean not null default false`. Alternativa descartada: `fit` en `RECIPE_TAGS`, que impediría filtrarlo sin romper la regla de etiquetas no seleccionables.

### Determinación de fit: señales de la fuente + contraste con macros

La extracción marca `is_fit` cuando la fuente comunica intención fit/saludable («fit», «saludable», «light», «proteico»…) y los macros estimados la respaldan (proteína suficiente, kcal razonables). Se implementa como instrucción del prompt de extracción y no como umbral duro en base de datos: el modelo decide con los macros como evidencia. Se deja sin marcar ante ausencia de señales o macros incoherentes. Alternativa descartada: umbral numérico fijo en SQL, que exigiría un criterio de negocio que aún no está definido.

### Barra de botones plegables con selección única por grupo

La barra vive en `components/recipe-book/filters.tsx`, entre el `<form>` de búsqueda y el `<fieldset>` de portadas. Expone solo tres controles principales: «Momento del día» y «Tipo de comida» como botones que despliegan sus opciones (una selección única por grupo), y «Recetas fit» como toggle. Las opciones se ocultan hasta desplegar su grupo para no saturar la superficie. Los botones reutilizan `patch()`/`filtersToParams` y el estado de la URL; `meal` se reutiliza para el momento y se añaden `food` y `fit`. El `<Select>` de `meal_type` y los selectores de estilo (`dish_type`) y tiempo máximo se retiran de la vista; el modelo conserva `dishType`/`maxMinutes` en la URL por compatibilidad, pero la interfaz ya no los expone.

### Compatibilidad y RPC

`create_recipe` lee `payload->>'foodType'` y `payload->>'isFit'`; `list_recipes` gana `food_filter public.food_type` y `fit_filter boolean`. Las recetas antiguas quedan con `food_type` nulo y `is_fit` falso, y no aparecen al filtrar por un tipo o por fit. Se replica en `hosted-setup.sql`.

## Risks / Trade-offs

- [Colisión de nombres «tipo de comida»] → se resuelve renombrando `meal_type` a «momento del día»; el diseño lo deja explícito para no mezclar los dos significados.
- [Recetas antiguas sin clasificar] → `food_type` anulable; quedan fuera de los filtros de tipo sin romper el listado general.
- [Fit mal clasificado por el modelo] → es una heurística de extracción; si falla, la receta no aparece en el apartado fit. Mitigación: señales claras en el prompt y, como seguimiento, edición manual en revisión.
- [Vocabulario de `food_type` discutible] → se fija un set inicial cerrado y se documenta como ampliable en una migración futura.
- [Conflicto con `redesign-recipe-book-category-first` (en curso)] → mi delta de `recipe-book` añade una barra nueva sin tocar sus requisitos; se reconcilia al archivar ambos.

## Migration Plan

1. Nueva migración: crear `public.food_type`, añadir `food_type` (nulo) e `is_fit` (default false), y redefinir `create_recipe`/`list_recipes` con los nuevos campos y filtros.
2. Actualizar `supabase/hosted-setup.sql` para reflejar las mismas funciones.
3. Desplegar código (esquemas, filtros, queries, vista y textos). No hay backfill obligatorio: las recetas antiguas quedan sin clasificar.
4. Verificar a 375, 768 y 1280 px y ejecutar `lint`, `typecheck`, `test` y `build`.

## Open Questions

- Umbral numérico concreto para el contraste de macros en fit (se resuelve afinando el prompt; no cambia specs ni tareas).
- Si `food_type` e `is_fit` deberían volverse editables en la revisión (seguimiento posterior).
