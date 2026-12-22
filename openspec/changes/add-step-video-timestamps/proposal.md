# Proposal

## Why

Al analizar un vídeo, la extracción genera los pasos de la receta sin referencia al momento del vídeo en el que ocurren. Para que el Service Mode pueda vincular cada paso con su instante en el vídeo, la extracción debe capturar y persistir la marca de tiempo de cada paso.

## What Changes

- La extracción desde vídeo SHALL devolver una marca de tiempo por paso (`startSeconds`, en segundos) cuando la fuente la proporcione (subtítulos con tiempos o capítulos); en caso contrario SHALL dejarla nula, sin inventarla.
- El esquema de paso gana el campo opcional `startSeconds`.
- La persistencia conserva la marca por paso y el detalle de la receta la devuelve.
- El Service Mode recibe la marca por paso como dato estructurado, sin interfaz visible todavía.

## Capabilities

### New Capabilities

Sin capacidades nuevas.

### Modified Capabilities

- `recipe-ingestion`: la extracción devuelve la marca de tiempo de cada paso.
- `recipe-library`: los pasos persisten y devuelven su marca de tiempo de vídeo.

## Impact

- **Esquema**: `lib/schemas/recipe.ts` (`stepSchema`, `fragmentStepSchema`).
- **Ingestión**: `lib/ingestion/youtube-transcript.ts` y `video-transcript.ts` conservan los segmentos con `start` y el `startSeconds` de los capítulos.
- **Extracción**: `lib/ai/handler.ts`, `lib/ai/gemini.ts` y `lib/ingestion/chunks.ts` incorporan marcas `[mm:ss]` en el texto; `lib/recipes/merge.ts` conserva el campo.
- **Persistencia**: migración de `recipe_steps.start_seconds`, `create_recipe`, `app/(app)/recipes/new/actions.ts` y `lib/recipes/queries.ts`.
- **Service Mode**: `types/service-mode.ts` y `app/(cook)/recipes/[id]/cook/page.tsx` exponen `startSeconds` por paso (sin UI).
