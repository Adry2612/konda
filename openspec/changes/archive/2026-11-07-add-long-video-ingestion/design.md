# Design

## Context

Ver `proposal.md` — Why.

Hoy `fetchYouTubeTranscript` devuelve texto plano truncado a 30.000 caracteres, `AiProvider.extractRecipe` devuelve un único `RecipeDraft`, `/api/ai/extract` responde `{ recipe }` y `CaptureFlow` mantiene un solo `draft`. La UI ya consume eventos SSE con `stage` y tiene una pantalla de revisión completa. El límite de 25 s por intento y la cadena de tres modelos se mantienen.

## Goals / Non-Goals

**Goals:**

- Procesar transcripciones largas sin perder el final.
- Detectar y fusionar recetas repartidas en fragmentos.
- Revisar varias recetas con el menor cambio de UI posible.
- Mantener el comportamiento actual cuando solo hay una receta.

**Non-Goals:**

- Transcribir audio a texto (se sigue dependiendo de subtítulos o descripción).
- Procesar en paralelo las unidades (la API de Gemini y el límite local no lo justifican).
- Editar recetas guardadas ni reordenar la cola.
- Cambiar el esquema de base de datos.

## Decisions

### 1. Planificación de unidades en el servidor

Nuevo `lib/ingestion/chunks.ts` con `planExtractionUnits(transcript): ExtractionUnit[]`.

- `ExtractionUnit = { index, title?, text }`.
- Si `transcript.chapters` tiene al menos dos capítulos con texto suficiente, se usa un capítulo por unidad y se fusionan los capítulos de menos de ~400 caracteres con el anterior.
- Si no, se parte el texto en fragmentos de ~14.000 caracteres cortando en el último límite de frase (`.`, `?`, `!`, salto) antes del límite, con ~800 caracteres de solape.
- Se agrupan unidades adyacentes hasta no superar 12 unidades. Si aun así se supera el máximo de caracteres (`MAX_TRANSCRIPT_CHARS = 160_000`), se devuelve `truncated: true` y la UI lo avisa.

Alternativa descartada: map-reduce con un resumen intermedio. Añade una llamada extra por vídeo y puede perder detalles de cantidades.

### 2. Transcripción con capítulos y tiempos

`youtube-transcript.ts` conserva los tiempos del WebVTT. Se añade `parseVttSegments` (cabecera + `start` en segundos) y se mantiene `parseVtt` como envoltorio de texto para no romper pruebas. Los metadatos de `yt-dlp` aportan `duration`, `chapters` y `title`.

Los capítulos se asignan a segmentos por rango de tiempo. Si un capítulo no tiene texto, se descarta. La descripción sigue siendo el último recurso y se trata como una sola unidad.

Alternativa descartada: usar solo el texto plano y trocear por longitud. Funciona, pero pierde los títulos de capítulo, que son la mejor pista para separar recetas de un recopilatorio.

### 3. Esquema de fragmentos y fusión

La extracción por unidades no puede exigir un borrador completo en cada llamada: una receta puede dejar los pasos para el fragmento siguiente. Se introduce `recipeFragmentSchema`:

- `title` obligatorio; `description`, tiempos, `difficulty`, `mealType`, `dishType`, `category` y `macros` nullable.
- `ingredients` y `steps` pueden venir vacíos.
- `firstStep` es relativo a los pasos del fragmento.

`mergeRecipeFragments` normaliza el título (minúsculas, sin acentos ni signos), agrupa por similitud de tokens (Jaccard ≥ 0,6 o contención) y fusiona:

- ingredientes por `normalizedName`: primera cantidad no nula, nota más larga, `firstStep` mínimo desplazado por los pasos ya acumulados;
- pasos en orden, descartando instrucciones idénticas consecutivas;
- etiquetas y tiempos: unión y primer valor no nulo;
- `description`: la más larga; `macros`: primer valor no nulo de cada campo.

Tras fusionar se completa lo obligatorio que falte con valores neutros (`difficulty: "medium"`, `dishType: "quick"`, `category: "other"`, `mealType` derivado de la categoría) y se valida con `recipeDraftSchema`. Un borrador que siga sin ingredientes o sin pasos se descarta sin bloquear a los demás.

Alternativa descartada: pedir al modelo un borrador completo por fragmento y deduplicar por título exacto. Falla con recetas largas y con títulos reformulados.

### 4. Contrato del proveedor y de la API

`AiProvider.extractRecipe` pasa a `extractRecipes(input, apiKey): Promise<RecipeDraft[]>`.

- Texto corto: una llamada con `recipeListResponseSchema` (`{ recipes: RecipeDraft[] }`).
- Unidades largas: una llamada por unidad con `fragmentListResponseSchema` (`{ recipes: Fragment[] }`), y fusión en el servidor.
- Vídeo directo: una llamada que devuelve lista (Gemini ya puede describir varias recetas).

`/api/ai/extract` responde `{ recipes: RecipeDraft[], warnings?: ("partial" | "truncated")[] }`. Es un cambio incompatible con el cliente actual, que se actualiza en el mismo cambio.

Alternativa descartada: mantener `recipe` y añadir `recipes`. Duplica la fuente de verdad y complica las pruebas.

### 5. Orquestación y fallos parciales

`extractRecipe` del handler:

1. Obtiene la transcripción (o usa el texto).
2. Planifica unidades.
3. Extrae cada unidad secuencialmente, emitiendo `stage: "structuring"` con `part` y `total`.
4. Acumula fragmentos; si una unidad falla por `timeout`, `invalid_result` o `provider_unavailable`, registra el fallo y continúa.
5. Si no hay ninguna receta, lanza el error más representativo (timeout si todas agotaron, invalid_result si todas devolvieron vacío).
6. Si hay recetas y algún fallo, añade `partial`. Si se truncó la fuente, añade `truncated`.

El evento SSE `stage` pasa a `{ id, part?, total? }`. `ExtractionProgress` muestra «Parte 2 de 4» bajo la etapa y ajusta la barra dentro del tramo de `structuring`.

La ruta declara `export const maxDuration = 600` para cubrir 12 unidades con 25 s cada una.

### 6. Cola de revisión en el cliente

`CaptureFlow` sustituye `draft` por:

```ts
type ReviewQueue = {
  drafts: RecipeDraft[];
  index: number;
  saved: number;
  discarded: number;
};
```

- `Guardar receta` guarda el borrador actual, incrementa `saved` y avanza.
- `Descartar` incrementa `discarded` y avanza.
- Con un solo borrador se conserva el comportamiento actual: al guardar se navega al detalle; al descartar se vuelve a captura.
- Al terminar una cola de varios, se muestra un resumen con guardadas/descartadas y enlaces a biblioteca y nueva captura.
- Los avisos `partial`/`truncated` se muestran sobre la revisión y no bloquean el guardado.
- El encabezado de la página muestra el título del borrador actual y, si hay varios, la posición «Receta 2 de 3».

Alternativa descartada: una lista con todas las recetas y guardado por lotes. El usuario pidió revisarlas una a una.

### 7. Límites y rendimiento

- `MAX_TRANSCRIPT_CHARS = 160_000` y `MAX_UNITS = 12`.
- 12 llamadas secuenciales con 25 s de margen cubren el peor caso en 5 minutos; el caso normal de un vídeo de una hora son 4-6 llamadas de 1-3 s.
- La caché de transcripciones no cambia.
- Los fragmentos no se guardan en memoria más allá de la petición.

## Risks / Trade-offs

- **Latencia en vídeos largos** → progreso por partes y límite de unidades; el usuario puede cancelar cerrando la pestaña.
- **Falsos negativos al fusionar** (dos recetas con títulos muy parecidos) → umbral alto y revisión manual antes de guardar; el usuario puede descartar la ficha sobrante.
- **Falsos positivos al fusionar** (una receta partida en dos) → solape entre fragmentos y prompt que pide repetir el título al continuar.
- **Coste de varias llamadas** → solo se paga cuando la transcripción supera una unidad; los vídeos cortos siguen con una llamada.
- **Los capítulos de YouTube no siempre son fiables** → solo se usan si hay al menos dos con texto; si no, se cae a fragmentos.
- **`maxDuration` depende del despliegue** → en local no aplica; en un hosting con límite menor habrá que ajustar el máximo de unidades.

## Migration Plan

Sin migración de datos. Despliegue normal. Rollback: restaurar el contrato `{ recipe }`, el truncado a 30.000 caracteres y el estado de borrador único; las recetas ya guardadas no se ven afectadas.

## Open Questions

Ninguna que cambie el alcance. El umbral exacto de similitud y el tamaño de fragmento se ajustan con las pruebas de fusión.
