# Tasks

## 1. Esquema

- [x] 1.1 Añadir `startSeconds: z.number().int().nonnegative().nullable().default(null)` a `stepSchema` y `fragmentStepSchema` y actualizar los tipos exportados; verificar con `npm run typecheck` y la suite de `tests/unit/recipe-schema.test.ts`.

## 2. Ingestión

- [x] 2.1 Añadir `startSeconds?: number` a `TranscriptChapter` y conservar el `start_time` en `chaptersFromMetadata`; verificar con `tests/unit/youtube-transcript.test.ts`.
- [x] 2.2 Conservar `segments` en el resultado de `fetchYouTubeTranscript` y `fetchVideoIngestion` (sin romper el texto plano); verificar con `tests/unit/video-transcript.test.ts`.

## 3. Extracción

- [x] 3.1 Construir el texto con marcas `[mm:ss]` absolutas por segmento y trocear sobre él en `lib/ingestion/chunks.ts`; verificar con `tests/unit/ingestion-chunks.test.ts`.
- [x] 3.2 Añadir la regla de `startSeconds` a `EXTRACTION_RULES` y `FRAGMENT_RULES` en `lib/ai/gemini.ts`; verificar con `tests/unit/ai-gemini.test.ts`.
- [x] 3.3 Conservar `startSeconds` al fusionar pasos en `lib/recipes/merge.ts`; verificar con `tests/unit/recipe-merge.test.ts`.

## 4. Persistencia

- [x] 4.1 Crear `supabase/migrations/<timestamp>_step_video_timestamps.sql` con `recipe_steps.start_seconds` y el `create_recipe` actualizado; verificar aplicándola dos veces y con una inserción que conserve la marca.
- [x] 4.2 Enviar `startSeconds` desde `saveRecipeDraft` y leerlo en `lib/recipes/queries.ts` (`DbStep`, `getRecipe`); verificar con `tests/unit/save-recipe.test.ts` y `tests/unit/recipe-queries.test.ts`.

## 5. Service Mode

- [x] 5.1 Añadir `startSeconds` a `CookingStep` en `types/service-mode.ts` y copiarlo en `app/(cook)/recipes/[id]/cook/page.tsx`; verificar con `npm run typecheck` y `tests/unit/components/service-mode.test.tsx`.

## 6. Verificación

- [x] 6.1 Ejecutar `npm run lint`, `npm run typecheck`, `npm run test` y `npm run build`.

## Workflow follow-up

- Aplicar la migración en Supabase antes de desplegar el código.
- Archivar el cambio tras la revisión.
