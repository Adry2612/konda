# Tasks

## 1. Esquema y datos del plan

- [ ] 1.1 Crear `supabase/migrations/<timestamp>_meal_plan.sql` con la tabla `meal_plan_entries`, el `check` de huecos, la única `(user_id, plan_date, meal, recipe_id)`, el índice por `(user_id, plan_date)` y políticas RLS que exijan `auth.uid()` y que la receta sea de la misma persona; verificar aplicándola en el proyecto de pruebas y con una consulta desde dos cuentas anónimas que la segunda no vea ninguna fila.
- [x] 1.2 Crear `lib/meal-planner/week.ts` con el lunes de una fecha, los siete días, la zona fija `Europe/Madrid` y el parseo de `?week`; verificar con `tests/unit/meal-planner-week.test.ts` los cambios de mes y año, el parámetro inválido y la ausencia de parámetro.
- [x] 1.3 Crear `lib/meal-planner/queries.ts` con la lectura de la semana por rango, agrupada por día y hueco y tolerante a una base sin migrar; verificar con una prueba unitaria de Supabase simulado que comprueba el rango enviado, la agrupación y el plan vacío ante error.
- [x] 1.4 Documentar en `docs/meal-planner.md` el modelo, la zona horaria, el orden de despliegue y la reversión; verificar que la tabla, las columnas y las rutas citadas existen en la migración y en las queries.

## 2. Recetas recientes

- [x] 2.1 Añadir `listRecentRecipes(limit)` a `lib/recipes/queries.ts` reutilizando `toSummary`, con orden por `created_at` descendente y límite acotado; verificar con `tests/unit/recipe-queries-recent.test.ts` el orden, el límite y la respuesta vacía ante error.

## 3. Recetario como listado filtrable

- [x] 3.1 Montar el menú de filtros en `app/(app)/recetario/page.tsx` con `parseLibraryFilters` y `listRecipes`, aplicando el resultado antes de agrupar; verificar que con un filtro activo solo se agrupan las recetas resultantes mediante una prueba unitaria del agrupado y una comprobación manual de los recuentos.
- [ ] 3.2 Alimentar `CategoryIndex` con las categorías presentes tras filtrar y ajustar el estado vacío para distinguir «sin recetas» de «sin resultados»; verificar con `tests/e2e/recipe-book.spec.ts` que no aparece ninguna categoría vacía y que el vacío filtrado enlaza a limpiar.
- [ ] 3.3 Trasladar el enlace a pendientes con contador a la cabecera del recetario y retirarlo de Inicio; verificar con `tests/e2e/markdown-import.spec.ts` que el contador aparece en `/recetario` y no en `/`.
- [x] 3.4 Extraer los textos del menú de filtros a un namespace `filters` y mover `pendingLink` a `recipeBook` en `messages/es.json` y `messages/en.json`, manteniendo la misma paridad de claves; verificar con la prueba de paridad de catálogos y una búsqueda de claves obsoletas en `components/` y `app/`.
- [x] 3.5 Retirar de `app/(app)/page.tsx` los filtros, el estado vacío de listado y los enlaces a limpiar filtros, revisando que el menú solo se importa desde el recetario; verificar con `npm run typecheck` y una búsqueda de `LibraryFiltersForm` en `app/`.
- [ ] 3.6 Actualizar `tests/e2e/library.spec.ts` a `tests/e2e/recipe-book.spec.ts` para abrir el menú, filtrar por portada, combinar con tiempo, limpiar y comprobar la URL en el recetario; ejecutar la spec.
- [x] 3.7 Actualizar `docs/accessibility.md` y `docs/responsive.md` con el menú de filtros y el listado filtrado del recetario; verificar que el texto coincide con los escenarios de las specs y con las rutas reales.

## 4. Inicio con plan semanal

- [x] 4.1 Crear `app/(app)/meal-plan-actions.ts` con `assignRecipeToSlot` y `removeRecipeFromSlot`: sesión, validación de fecha, hueco y receta, conflicto idempotente y `revalidatePath("/")`; verificar con una prueba unitaria con Supabase simulado que cubre el caso correcto, el duplicado y la receta ajena.
- [x] 4.2 Crear el selector de receta por hueco como `<dialog>` accesible con búsqueda sobre `listRecipes`, cierre con Escape, foco devuelto y aviso de error; verificar con `tests/unit/components/recipe-picker.test.tsx` la búsqueda, la selección, el error y el teclado.
- [x] 4.3 Crear la rejilla semanal (`DayColumn`, `MealSlot`) reutilizando `RecipeCard`, `Button` y los tokens existentes, con el día actual destacado, navegación entre semanas y retirada por receta; verificar con `tests/unit/components/meal-planner.test.tsx` los siete días, el orden de las recetas, el día de hoy y la retirada.
- [ ] 4.4 Componer `app/(app)/page.tsx` como Inicio: plan de la semana desde `?week`, bloque del plan de hoy y, si hoy está vacío, `listRecentRecipes`, con acceso a nueva receta; verificar con `tests/e2e/home.spec.ts` los casos «hoy con plan», «hoy vacío con recientes» y «sin recetas».
- [x] 4.5 Añadir los catálogos ES/EN de Inicio y del plan (`home`, `mealPlanner`, `nav.home`) manteniendo la paridad; verificar con la prueba de paridad de mensajes y con una búsqueda de texto hardcodeado en los componentes nuevos.
- [ ] 4.6 Cubrir accesibilidad de Inicio: nombres accesibles de huecos y acciones, objetivos de 44 px, `role="status"` para el error de guardado y axe sin violaciones graves con el plan visible; verificar con `tests/e2e/accessibility.spec.ts` y una comprobación manual de teclado.
- [ ] 4.7 Verificar la rejilla a 375, 768 y 1280 px sin scroll horizontal ni etiquetas recortadas (apilada, dos columnas y siete columnas) y anotar el resultado en `docs/responsive.md`; ejecutar `tests/e2e/responsive.spec.ts`.

## 5. Navegación

- [x] 5.1 Renombrar la entrada de la raíz a `nav.home` («Inicio») en `components/app-shell/main-nav.tsx`, conservando `match: ["/", "/recipes"]`, icono y estado activo; verificar con `tests/e2e/shell.spec.ts` que Inicio queda activo en `/` y en `/recipes/new` y que el resto no cambia.
- [x] 5.2 Actualizar la nota de navegación en `docs/accessibility.md` con los cinco accesos y el nombre «Inicio»; verificar que el texto coincide con `main-nav.tsx` y con los catálogos.

## 6. Verificación de integración

- [x] 6.1 Ejecutar `npm run lint`, `npm run typecheck`, `npm run test` y `npm run build`; verificar que todo pasa sin dependencias nuevas y sin tokens visuales añadidos.
- [ ] 6.2 Ejecutar `tests/e2e/auth.spec.ts`, `tests/e2e/home.spec.ts`, `tests/e2e/recipe-book.spec.ts`, `tests/e2e/responsive.spec.ts`, `tests/e2e/accessibility.spec.ts`, `tests/e2e/markdown-import.spec.ts` y `tests/e2e/shell.spec.ts`; registrar cualquier 429 de Supabase y repetir solo las specs afectadas.
- [ ] 6.3 Revisar manualmente una semana pasada, la actual y una futura: alta en varios huecos, duplicado ignorado, retirada y recarga de la URL; verificar que el plan no se mezcla entre dos cuentas.

## Workflow follow-up

- Aplicar la migración en Supabase antes de desplegar el código y comprobar el plan en producción con dos cuentas.
- Archivar el cambio después de la revisión visual y de la verificación completa.
