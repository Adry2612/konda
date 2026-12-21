# Plan semanal de comidas

Inicio (`/`) es la portada de Konda: muestra el plan de hoy y el organizador de
la semana. El listado completo con filtros vive en el recetario (`/recetario`).

## Modelo

La migración `supabase/migrations/20261117120000_meal_plan.sql` crea
`public.meal_plan_entries`:

| Columna | Tipo | Notas |
| --- | --- | --- |
| `id` | `uuid` | Clave primaria. |
| `user_id` | `uuid` | Referencia a `auth.users`; RLS por `auth.uid()`. |
| `plan_date` | `date` | Día al que pertenece la entrada. |
| `meal` | `text` | `breakfast`, `lunch`, `dinner` o `snack` con `check`. |
| `recipe_id` | `uuid` | Referencia a `public.recipes` con `on delete cascade`. |
| `created_at` | `timestamptz` | Orden dentro de un hueco. |

Restricciones y políticas:

- `unique (user_id, plan_date, meal, recipe_id)`: repetir la misma receta en el
  mismo hueco es idempotente y la acción lo trata como éxito.
- Índice `(user_id, plan_date)` para leer la semana en una sola consulta.
- RLS: `select`, `update` y `delete` exigen `user_id = auth.uid()`; `insert` y
  `update` exigen además que la receta pertenezca a la misma cuenta, porque la
  clave foránea por sí sola no garantiza la propiedad.
- Borrar una receta elimina sus entradas del plan en cascada.

Un hueco admite varias recetas; se muestran en orden de creación y se retiran
una a una.

## Semanas y zona horaria

- La semana va de lunes a domingo y se identifica en la URL con
  `/?week=YYYY-MM-DD` (el lunes). Sin parámetro se usa la semana que contiene
  hoy; un valor inválido cae también en la semana actual.
- Todo el cálculo usa cadenas `YYYY-MM-DD` y aritmética en UTC
  (`lib/meal-planner/week.ts`), así que no depende de la zona del servidor.
- «Hoy» se resuelve con la zona fija `Europe/Madrid`
  (`APP_TIME_ZONE`). La zona por usuario queda fuera de alcance.

## Lectura y escritura

- `lib/meal-planner/queries.ts` lee la semana en una consulta con la receta
  embebida y devuelve siete días con los cuatro huecos. Si la migración no está
  aplicada, registra el error y devuelve la semana vacía para no tumbar Inicio.
- `app/(app)/meal-plan-actions.ts` expone las Server Actions:
  `assignRecipeToSlot`, `removeRecipeFromSlot` y `searchRecipesForPicker`.
  Validan sesión, fecha, hueco y receta con Zod, y revalidan `/` al guardar.
- Los textos de error (`unauthorized`, `invalid_input`, `recipe_not_found`,
  `save_failed`) se traducen en el cliente desde `mealPlanner.errors`.

## Despliegue y reversión

1. Aplicar la migración en el proyecto alojado desde el SQL Editor antes de
   desplegar el código (no hay Supabase local en este proyecto).
2. Desplegar el código y comprobar con dos cuentas que cada una solo ve su plan.
3. Reversión: restaurar la versión anterior del código y, si hace falta,
   `drop table public.meal_plan_entries`. No hay datos previos que migrar.
