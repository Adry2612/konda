# Tasks

## 1. Modelo y persistencia

- [x] 1.1 Ampliar `lib/schemas/recipe.ts` con `miseEnPlace` (máx. 12 × 160) y `temperatures` por paso (0–350 °C, contextos, procedencia, máx. 3) y sus tipos; verificar con pruebas de casos válidos, límites y valores fuera de rango.
- [x] 1.2 Crear la migración que añade `recipes.mise_en_place` y `recipe_steps.temperatures` y redefine `create_recipe` desde la última versión; verificar en el SQL Editor del dashboard que se puede aplicar dos veces sin error.
- [x] 1.3 Sincronizar `supabase/hosted-setup.sql` y verificar en el dashboard que una receta con mise y temperaturas se guarda y se lee, y que un valor inválido no deja filas huérfanas.
- [x] 1.4 Actualizar `saveRecipeDraft`, `getRecipe`, los tipos de `RecipeDetail` y el mapeo de pasos para transportar ambos campos; verificar que una receta antigua devuelve `null` y `[]` sin errores.

## 2. Extracción

- [x] 2.1 Añadir las reglas al prompt y al esquema que ve Gemini: mise solo si es explícito, temperaturas de fuente solo si se dicen, sugerencias marcadas, una por contexto y ninguna en pasos sin calor; verificar con pruebas del proveedor simulado para cada caso.
- [x] 2.2 Ampliar `recipeFragmentSchema` y la fusión de fragmentos para conservar mise y temperaturas, deduplicar y priorizar `recipe` sobre `suggested`; verificar con pruebas de dos fragmentos y de datos solapados.
- [x] 2.3 Comprobar que la revisión conserva ambos campos al cambiar comensales, portada, utensilios u otros datos; verificar con una prueba del borrador y del guardado.

## 3. Presentación

- [x] 3.1 Crear el bloque de mise en place (etiqueta, regla de acento, lista sin numerar) y colocarlo antes de los ingredientes en el detalle; verificar que una receta con mise lo muestra y una sin mise no deja hueco.
- [x] 3.2 Mostrar el mise en place en la revisión en modo compacto y solo lectura; verificar que no se convierte en paso ni altera la numeración.
- [x] 3.3 Implementar `StepTemperatures` y `formatTemperature` con contextos traducidos, °C en español y °C/°F en inglés, e insignia «Sugerida»; verificar con pruebas de cada contexto, procedencia y paso sin temperatura.
- [x] 3.4 Integrar las temperaturas en `RecipeSteps` (detalle y revisión) y en el paso actual del Service Mode; verificar que la narración chef no las oculta y que el temporizador no cambia.
- [x] 3.5 Añadir los textos ES/EN de mise, contextos, sugerencia y etiquetas; verificar la paridad de claves.

## 4. Compatibilidad y verificación

- [x] 4.1 Probar una receta guardada antes del cambio (sin campos) en detalle y Service Mode; verificar que no aparecen bloques vacíos ni errores.
- [x] 4.2 Añadir una prueba e2e con una receta sembrada: revisión, detalle y Service Mode con mise y dos temperaturas; cambiar a inglés y comprobar °F; verificar la navegación y el temporizador.
- [x] 4.3 Ejecutar `axe` sobre el bloque de mise y las temperaturas; verificar que no hay violaciones graves y documentar la advertencia de que las sugerencias no son una garantía de seguridad alimentaria.
- [x] 4.4 Ejecutar `npm run lint`, `npm run typecheck`, `npm run test` y `npm run build`; verificar que todo pasa.

## Workflow follow-up

- Archivar el cambio tras la revisión y la verificación.
