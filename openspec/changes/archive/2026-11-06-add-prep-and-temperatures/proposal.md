# Proposal

## Why

Dos detalles separan una receta correcta de una que sale bien: la preparación previa —el mise en place— y la temperatura adecuada del aceite, el horno o el interior del alimento. Hoy el mise en place se pierde entre los pasos numerados o no existe, y las temperaturas no se capturan ni se muestran, así que la persona tiene que improvisar.

Este cambio incorpora ambos datos al modelo de receta y a la presentación, distinguiendo lo que dice la fuente de lo que Konda recomienda.

## What Changes

- **Mise en place opcional**: la extracción detecta si la fuente incluye una preparación previa y la guarda como lista de tareas (`miseEnPlace`). Si no existe, el campo queda nulo y no se inventa.
- **Presentación destacada**: el detalle muestra el mise en place al principio, antes de los ingredientes y los pasos, como un bloque propio con etiqueta y regla de acento. No se numera ni cuenta como paso.
- **Temperaturas por paso**: cada paso puede llevar hasta tres temperaturas con contexto (aceite, horno, interior, agua u otro) y procedencia (`recipe` si la fuente la dice, `suggested` si la añade Konda).
- **Sugerencias marcadas**: la IA solo propone temperatura cuando la técnica lo justifica y la fuente no la da; la interfaz la muestra con una insignia «Sugerida». Las temperaturas de la fuente no llevan insignia.
- **Unidades**: se guarda en grados Celsius; en español se muestra °C y en inglés se añaden los °F equivalentes.
- **Dónde se ven**: revisión del borrador, detalle de la receta y paso actual del Service Mode, junto a la duración existente.
- **Compatibilidad**: las recetas guardadas antes de este cambio no muestran mise en place ni temperaturas hasta que se vuelvan a procesar; no se inventan datos retroactivos.
- **Fuera de alcance**: editar o borrar mise en place y temperaturas en la revisión, termómetro en vivo, conversión manual de unidades y garantías de seguridad alimentaria.

## Capabilities

### New Capabilities

Ninguna: el cambio amplía capacidades existentes.

### Modified Capabilities

- `recipe-ingestion`: la extracción detecta mise en place y temperaturas con procedencia; el borrador las conserva.
- `recipe-library`: el detalle muestra el mise en place al inicio y las temperaturas en los pasos.
- `cooking-session`: el Service Mode muestra las temperaturas del paso actual.

## Impact

- `lib/schemas/recipe.ts`, prompt y validación en `lib/ai/gemini.ts`, `lib/ai/handler.ts`, `lib/ai/types.ts`.
- Migración de `recipes.mise_en_place` y `recipe_steps.temperatures`, actualización de `create_recipe`, `supabase/hosted-setup.sql`, consultas y guardado.
- `app/(app)/recipes/new/capture-flow.tsx`, detalle de receta, `components/chef-modes/recipe-steps.tsx`, Service Mode y mensajes ES/EN.
- Pruebas de esquema, extracción, migración/RPC, presentación y e2e con una receta sembrada; documentación de seguridad y accesibilidad.
- Dependencia de secuencia: debe aplicarse después de `add-social-video-ingestion` para partir del último `create_recipe` y del detalle actual.
