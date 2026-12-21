# Design

## Context

Ver proposal.md - Why. Hoy la ingestión descarta los tiempos: `downloadTrack` ya devuelve `TranscriptSegment[]` con `start`, y `chaptersFromMetadata` calcula `start_time`/`end_time` pero los abandona al devolver `{ title, text }`. La extracción envía a Gemini solo texto plano y el esquema de paso no tiene campo de tiempo; `recipe_steps` tampoco.

## Goals / Non-Goals

**Goals:**

- Capturar la marca de tiempo de cada paso en la extracción y conservarla hasta el Service Mode.
- Mantener el comportamiento actual cuando la fuente no aporta tiempos.

**Non-Goals:**

- Interfaz visible en el Service Mode (badge, seek del reproductor): queda para otro cambio.
- Marcas para texto pegado o transcripción de audio: solo hay marcas cuando existen subtítulos o capítulos con tiempos.

## Decisions

### La marca la devuelve Gemini

Se incrustan marcas `[mm:ss]` absolutas en la transcripción que recibe el modelo y se le pide devolver `startSeconds` por paso leyendo la marca más cercana. Alternativas descartadas: usar solo capítulos (cubre parte de los pasos) y mapeo determinista posterior (frágil porque el modelo normaliza y traduce).

### Campo `startSeconds` nulo por defecto

`stepSchema` y `fragmentStepSchema` ganan `startSeconds: number | null` con `default(null)`. El nombre es consistente con el glosario (`GlossaryVideo.startSeconds`). Es nulo cuando la fuente no tiene tiempos, sin romper fixtures antiguos.

### Propagación de segmentos con tiempos

`TranscriptSegment[]` viaja con el transcript y `TranscriptChapter` gana `startSeconds`. El texto con marcas se construye una sola vez con tiempos absolutos (por segmento) y se trocea sobre ese texto, de modo que los marcadores viajan con cada unidad y no hay que recalcular offsets.

### Persistencia idempotente

Migración que añade `recipe_steps.start_seconds integer` (nulo, `> 0`) y reemplaza `create_recipe` para insertarlo. `getRecipe` devuelve `startSeconds` en cada paso.

### Service Mode como passthrough

`CookingStep` gana `startSeconds` y `cook/page.tsx` lo copia desde el detalle. Sin UI.

## Risks / Trade-offs

- [Solo subtítulos con tiempos] Las marcas no existen para descripción, audio o texto → `startSeconds` nulo y la UI futura lo omite.
- [Gemini inventa marcas] → la regla pide devolver la marca más cercana y null si no la hay; el esquema valida rango no negativo.
- [Desajuste al trocear] → las marcas absolutas se incrustan antes de trocear y las pruebas de chunks cubren el caso.
- [Migración sin aplicar] → `add column if not exists` y `create_recipe` reemplazado son idempotentes; se aplica la migración antes del código.

## Migration Plan

1. Aplicar `supabase/migrations/<timestamp>_step_video_timestamps.sql` en el proyecto alojado.
2. Desplegar el código.
3. Reversión: restaurar el código anterior y, si se quiere, `drop column`.
