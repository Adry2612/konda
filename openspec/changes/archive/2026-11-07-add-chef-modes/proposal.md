# Proposal

## Why

Konda convierte vídeos en recetas fiables, pero el tono es siempre el mismo. Hay interés en un modo curioso, inspirado en la serie The Bear, que narre los pasos con la personalidad de los personajes de una cocina profesional. Debe ser un extra opcional: no puede cambiar ingredientes, cantidades, tiempos ni la forma en que se extrae o se guarda la receta.

## What Changes

- **Nueva opción en Ajustes**: «Modo The Bear», desactivado por defecto, que se guarda en el navegador junto a las demás preferencias.
- **Narración por personajes**: con el modo activo, tras extraer la receta se genera una **versión narrada** de los pasos. Cada paso se asigna a un personaje según su tarea: Sydney (mise en place), Carmy (cocción crítica), Richie (emplatado) y Marcus (repostería y reposos), con su tono y la jerga de cocina profesional, más una frase de cierre.
- **Capa aparte**: la receta original no se modifica. La narración se guarda en un campo adicional y se muestra solo cuando el modo está activo; al desactivarlo, la receta vuelve a verse tal cual.
- **Garantías de utilidad**: la narración debe conservar cantidades, temperaturas y tiempos de cada paso. Si un paso no los conserva, ese paso se muestra con su texto original. Si la generación falla, la receta se guarda igualmente sin narración.
- **Vistas**: el detalle, la revisión y el Service Mode muestran el nombre del personaje y la instrucción narrada, y el detalle muestra la frase de cierre y una etiqueta de dificultad temática (solo visual).
- **Arquitectura de modos**: el estilo se modela como un «modo» identificado, para poder añadir otros en el futuro sin tocar la extracción.
- Fuera de alcance: la carta de menú con varios platos.

## Capabilities

### New Capabilities

- `chef-modes`: modos de narración opcionales que reescriben los pasos de una receta con una personalidad sin alterar sus datos, empezando por el modo The Bear.

### Modified Capabilities

- `cooking-session`: el Service Mode muestra la narración y el personaje de cada paso cuando el modo está activo y la receta la tiene.

## Impact

- `app/(app)/settings`: nuevo bloque de preferencias de modo.
- Nuevo `lib/chef-modes/` (preferencia, catálogo de personajes, validación de la narración).
- `lib/ai/types.ts`, `lib/ai/gemini.ts`: operación `narrateRecipe` con el prompt del modo.
- `app/api/ai/extract/route.ts` y `lib/ai/handler.ts`: cabecera del modo y segunda llamada tolerante a fallos.
- `app/(app)/recipes/new/capture-flow.tsx`, `app/(app)/recipes/[id]/page.tsx`, `app/(cook)/recipes/[id]/cook/service-mode.tsx`: vistas con narración.
- Migración de base de datos: columna `styled jsonb` en `recipes` y `create_recipe`; `hosted-setup.sql`.
- `messages/es.json` y `messages/en.json`; pruebas de validación de la narración, del handler y de las vistas.
- Sin cambios en el esquema ni el flujo de extracción estándar.
