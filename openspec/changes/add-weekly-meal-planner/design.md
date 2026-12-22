# Design

## Context

Ver `proposal.md` para la motivación. El estado actual que condiciona el enfoque:

- `/` es hoy un Server Component que resuelve filtros desde `searchParams`, llama a `listRecipes` (RPC `list_recipes`) y compone `LibraryFiltersForm` + tarjetas.
- `/recetario` ya lista todas las recetas y las agrupa por categoría con `groupRecipesByCategory` e `CategoryIndex`, pero no tiene filtros.
- `LibraryFiltersForm` es un componente cliente con `<dialog>` nativo, estado en la URL vía `filtersToParams` y `usePathname`, así que funciona en cualquier ruta.
- No existe ninguna tabla de planificación. Las políticas RLS del proyecto siguen el patrón `user_id = (select auth.uid())` de `supabase/hosted-setup.sql`, y las acciones de servidor viven junto a la ruta con `"use server"` y `revalidatePath`.
- `RecipeCard`, `Select`, `Button` y los tokens de `app/globals.css` son reutilizables sin introducir estilos nuevos.

## Goals / Non-Goals

**Goals:**

- Plan semanal persistido por cuenta, con RLS y sin filtraciones entre usuarios.
- Recetario como único listado completo y filtrable, conservando agrupación e índice.
- Inicio como portada: plan de hoy o, si no hay, últimas recetas.
- Navegación accesible por teclado y sin scroll horizontal a 375, 768 y 1280 px.

**Non-Goals:**

- Zona horaria por usuario o detección automática de la zona del navegador.
- Planes compartidos, invitaciones o sincronización en tiempo real entre pestañas.
- Listas de compra derivadas del plan.
- Edición avanzada del plan (duplicar semanas, plantillas, arrastrar y soltar).

## Decisions

### Tabla `meal_plan_entries` en lugar de JSON o almacenamiento local

Nueva tabla con `id`, `user_id`, `plan_date` (`date`), `meal` (`text` con `check` a los cuatro valores), `recipe_id` (FK a `public.recipes` con `on delete cascade`), `created_at`. Índice por `(user_id, plan_date)` y restricción única `(user_id, plan_date, meal, recipe_id)` para que repetir la misma receta en el mismo hueco sea idempotente.

Alternativas descartadas: guardar el plan como JSON en `profiles` (peor consulta por fecha, RLS menos granular y escrituras que compiten) y `localStorage` (el usuario eligió persistencia por cuenta entre dispositivos).

Las políticas exigen `user_id = auth.uid()` y, además, que la receta referenciada pertenezca a la misma persona (`exists` sobre `recipes`), porque la FK por sí sola no garantiza la propiedad. `on delete cascade` evita entradas huérfanas al borrar una receta.

### Semana en la URL y renderizado en servidor

`/?week=YYYY-MM-DD` identifica el lunes de la semana; sin parámetro se usa la semana que contiene hoy. El servidor calcula los siete días y consulta las entradas de ese rango en una sola lectura. Recargar o compartir reproduce la semana. Alternativa descartada: navegar la semana solo en cliente, que pierde la URL compartible y obliga a otra fuente de verdad.

`lib/meal-planner/week.ts` concentra el cálculo con cadenas `YYYY-MM-DD` y aritmética en UTC, sin dependencias nuevas. La validación del parámetro rechaza fechas inválidas y cae en la semana actual. La suite unitaria cubre lunes de una semana, cambio de mes y año, y parámetros basura.

### «Hoy» con zona fija `Europe/Madrid`

No conocemos la zona de cada persona y añadir detección por navegador obliga a un salto de hidratación. Se fija `Europe/Madrid` en una constante documentada y se resuelve con `Intl.DateTimeFormat`, de modo que el plan de hoy no cambie entre servidor y cliente dentro de España. Queda como no-goal la zona por usuario.

### Huecos fijos reutilizando `MEAL_TYPES`

Los huecos son `breakfast`, `lunch`, `dinner` y `snack`, los mismos valores que los filtros y las etiquetas de receta (`lib/recipes/filters.ts`). Se muestran siempre, aunque estén vacíos. La etiqueta traducida sale de `messages` para no duplicar el mapa de comidas.

### Server Actions para asignar y retirar

`app/(app)/meal-plan-actions.ts` con `"use server"`: `assignRecipeToSlot` y `removeRecipeFromSlot`, validando fecha, hueco y receta, comprobando sesión con `getCurrentUser` y llamando `revalidatePath("/")`. Devuelven un resultado discriminado (`ok`/`error`) como las acciones de la despensa. El selector es un `<dialog>` nativo cliente que llama la acción con `useTransition` y cierra al confirmar; un fallo mantiene el diálogo abierto y muestra el aviso.

### Inicio como composición, no como listado

`app/(app)/page.tsx` lee `week` y la sesión, consulta el plan de la semana y decide el bloque de recetas: si hoy tiene entradas, las muestra agrupadas por hueco; si no, `listRecentRecipes(6)`. Se añade `listRecentRecipes` a `lib/recipes/queries.ts` con `select` de las columnas de resumen, `order("created_at", { ascending: false })` y `limit`, reutilizando `toSummary`.

El plan semanal se presenta como una rejilla de días: apilada a 375 px, dos columnas a 768 px y siete a 1280 px. La rejilla no usa scroll horizontal, y cada hueco es una lista con acciones de 44 px.

### Filtros trasladados al recetario y textos en un namespace propio

`/recetario` reutiliza `LibraryFiltersForm` (que ya deriva la ruta con `usePathname`) recibiendo `initial` desde `parseLibraryFilters` y aplicando el resultado a `listRecipes` antes de agrupar. El índice de categorías se alimenta de los grupos ya filtrados, de modo que no aparecen categorías vacías.

Los textos del menú de filtros pasan de `library.*` a un namespace `filters.*` porque el menú deja de pertenecer a una pantalla concreta; se actualizan ambos catálogos manteniendo paridad de claves. El enlace `pendingLink` se mueve a la cabecera del recetario y su clave pasa a `recipeBook.*`.

### Navegación

`components/app-shell/main-nav.tsx` cambia la etiqueta de la raíz a `nav.home` («Inicio») manteniendo `match: ["/", "/recipes"]`, el icono y el estado activo. No se añaden entradas ni se altera el orden.

## Risks / Trade-offs

- **[Migración sin aplicar]** La tabla no existe en un entorno antiguo y las lecturas fallan → `getWeekPlan` captura el error, registra el motivo y devuelve un plan vacío con un aviso `role="status"`; el resto de la aplicación sigue funcionando. Se documenta el orden de despliegue (migración antes que código).
- **[Zona horaria]** Alguien fuera de `Europe/Madrid` puede ver «hoy» desplazado → se documenta la constante y se deja como no-goal; el cálculo está aislado para poder parametrizarlo después.
- **[Semana en móvil]** Siete días no caben a 375 px → rejilla apilada por día con encabezado pegajoso de la semana; la suite responsive verifica 375, 768 y 1280 px.
- **[Duplicados en un hueco]** Repetir la misma receta se ignora por la restricción única → la acción trata el conflicto como éxito idempotente, sin duplicar la tarjeta.
- **[Coherencia de textos]** Mover claves de i18n puede desincronizar ES/EN → la prueba de paridad de catálogos existente cubre el cambio y se actualiza junto con las claves.

## Migration Plan

1. Aplicar `supabase/migrations/<timestamp>_meal_plan.sql` en el proyecto alojado (SQL Editor o CLI) antes de desplegar el código.
2. Desplegar el código: Inicio y recetario nuevos, navegación renombrada.
3. Verificar en producción que el plan de una cuenta no aparece en otra y que una receta borrada desaparece de sus huecos.
4. Reversión: restaurar la versión anterior del código y, si hace falta, `drop table public.meal_plan_entries`; no hay datos preexistentes que migrar.
