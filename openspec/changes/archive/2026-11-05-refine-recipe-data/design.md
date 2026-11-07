# Design

## Context

Ver `proposal.md` — Why.

Hoy `recipeDraftSchema` tiene `prepMinutes`, `cookMinutes`, `tags` libres y `macros` con `kcal/protein/carbs/fat/estimated` sin base declarada. El total se calcula en cliente y servidor sumando prep + cocción tal como llega. La BD guarda `macros jsonb` y `tags text[]`, y `create_recipe` recibe el borrador como `jsonb`. No hay campo de comensales. Los cambios de `add-long-video-ingestion` (fusión de fragmentos) ya existen en el código y deben convivir con los campos nuevos.

## Goals / Non-Goals

**Goals:**

- Que el tiempo mostrado refleje trabajo real y que la espera sea visible pero separada.
- Vocabulario culinario de España de forma fiable y comprobable.
- Comensales y macros por 100 g utilizables para escalar y comparar.
- Mantener legibles las recetas guardadas antes del cambio.

**Non-Goals:**

- Escalar cantidades de ingredientes según comensales (queda para después).
- Recalcular o recategorizar recetas antiguas.
- Editar recetas ya guardadas.
- La carta de menú con varios platos.

## Decisions

### 1. Tiempos: activo + espera, y total = activo

Se añade `waitMinutes` (nullable) y se mantienen `prepMinutes` y `cookMinutes` con una definición más estricta en el prompt: preparación = manos ocupadas; cocción = tiempo en fuego u horno hasta estar listo; espera = marinado, reposo, levado, enfriado. Un guiso de tres horas al fuego sigue siendo cocción: no se esconde nada, pero se evita que el marinado de una noche infle el total.

El total sigue siendo `prep + cook` calculado en un único helper `activeMinutes()` usado por tarjeta, detalle y revisión, para que no vuelvan a divergir. La revisión muestra tres campos numéricos editables.

Alternativa descartada: recalcular el tiempo a partir de las duraciones de los pasos. Los pasos rara vez traen duración fiable y daría ceros.

### 2. Nombres de España: prompt + glosario determinista

El prompt pide el vocabulario de España, pero un modelo falla con regionalismos poco frecuentes. Se añade `lib/recipes/spanish-names.ts`: un mapa normalizado (sin acentos, singular) de regionalismos a su equivalente, aplicado tras la extracción a cada ingrediente. Si hay sustitución, el nombre original pasa a `note` salvo que ya haya una nota.

El glosario cubre cortes de carne («asado de tira» → «costillas de ternera», «vacío» → «falda»…), verduras y frutas (palta, choclo, frutilla, durazno, zapallo, ají, papa, poroto) y básicos (crema de leche → nata, maní → cacahuete, camarones → gambas, carne molida → carne picada). Es una lista corta y fácil de ampliar; se prueba con casos reales.

Alternativa descartada: depender solo del prompt. No es verificable y varía entre modelos.

### 3. Clasificación básica

`tags` deja de generarse. El esquema añade `cookingMethod` (enum: `oven | pan | grill | stew | boil | fry | steam | raw | other`) y `mainIngredient` (texto corto). El tipo de comida ya existe como `mealType`. La columna `tags` se mantiene para las recetas antiguas y se guarda vacía en las nuevas, de modo que no hace falta migrar datos ni romper la búsqueda.

El prompt prohíbe etiquetas libres y el esquema las ignora: se elimina `tags` del esquema de extracción y se rellena con `[]` al guardar. La UI de tarjeta y detalle muestra los tres datos y, si no existen, cae a las etiquetas antiguas.

### 4. Comensales

`servings` (entero 1–50) y `servingsEstimated` (booleano) son obligatorios en el borrador. Si la fuente no lo dice, el modelo estima y marca `servingsEstimated: true`. La revisión lo muestra como un campo numérico con la indicación «estimado». En BD son columnas `servings integer` y `servings_estimated boolean`, nullables para recetas antiguas.

### 5. Macros por 100 g

`macrosSchema` pasa a `{ kcal, protein, carbs, fat, estimated: true, basis: "per100g", totalGrams }`, donde los valores son por 100 g y `totalGrams` es el peso estimado del plato terminado. El helper `lib/recipes/macros.ts` expone `macrosFor(macros, servings, view)`: `per100g` devuelve los valores tal cual; `total` multiplica por `totalGrams / 100`; `serving` divide ese total entre `servings`. Si falta `totalGrams` o `servings`, la vista no está disponible.

Los macros antiguos no llevan `basis` y se muestran como «valores originales» sin selector. No se migran porque no se puede saber qué base tenían. El selector vive en un componente de cliente y la elección se guarda en `sessionStorage`.

Alternativa descartada: guardar siempre el total y derivar el resto. Los modelos estiman mejor por 100 g, que es una base que aparece en tablas nutricionales, y un total sin peso es inverificable.

### 6. Contrato con el modelo y fusión

Los esquemas de extracción añaden los campos nuevos y mantienen la simplificación de topes ya aplicada para Gemini. En la fusión de vídeos largos, `waitMinutes`, `servings`, `cookingMethod`, `mainIngredient` y `macros` se toman del primer fragmento con valor no nulo, igual que el resto de campos escalares, y los comensales por defecto de una receta fusionada sin dato son 2 marcados como estimados.

### 7. Base de datos

Una migración idempotente añade `wait_minutes integer`, `servings integer`, `servings_estimated boolean`, `cooking_method` (enum `cooking_method`) y `main_ingredient text` a `recipes`, y actualiza `create_recipe` para guardarlos. `list_recipes` no cambia. `hosted-setup.sql` se sincroniza.

## Risks / Trade-offs

- **El glosario puede sustituir mal una palabra ambigua** → solo se aplica a ingredientes completos o a su última palabra tras normalizar, y la nota conserva el original para poder revisarlo.
- **Los macros estimados por 100 g siguen siendo aproximados** → siempre se muestran como estimación, con la base visible y sin vista cuando falta el peso.
- **El modelo puede seguir inflando tiempos** → el desglose es visible y editable en la revisión; el total activo evita el caso más común.
- **Recetas antiguas quedan sin comensales ni clasificación** → se muestran como hasta ahora; recapturarlas las actualiza.
- **Cambio de contrato del esquema** → se actualiza a la vez cliente, servidor y pruebas; la normalización tolerante del guardado completa lo que falte en borradores abiertos.

## Migration Plan

Aplicar la migración en Supabase (SQL Editor) antes de usar la app; es idempotente. Rollback: las columnas son nullables y la app antigua las ignora.

## Open Questions

Ninguna que cambie el alcance. La lista exacta del glosario se amplía con los casos que aparezcan.
