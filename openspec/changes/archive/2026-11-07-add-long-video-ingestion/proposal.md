# Proposal

## Why

La transcripción se corta hoy a 30.000 caracteres, así que en vídeos de más de ~30 minutos la extracción pierde el final y devuelve recetas incompletas sin avisar. Además, un vídeo largo suele contener varias recetas (recopilatorios, menús completos) y la captura solo admite una ficha, de modo que el resto se pierde.

## What Changes

- **Transcripción completa**: se deja de truncar a 30.000 caracteres; se admite hasta un límite alto y se procesa por partes.
- **Extracción por capítulos o fragmentos**: si el vídeo trae capítulos, cada capítulo es una unidad; si no, la transcripción se divide en fragmentos con solape y se extrae cada uno.
- **Varias recetas por fuente**: cada unidad puede devolver una o varias recetas; los fragmentos de una misma receta se fusionan por título e ingredientes.
- **Revisión secuencial**: la revisión muestra «Receta 1 de N» y permite guardar o descartar cada una y pasar a la siguiente; al terminar indica el resumen y no deja más pasos.
- **Fallo parcial**: si una parte falla, se conservan las recetas obtenidas y se avisa de que parte del vídeo no se pudo procesar.
- **Progreso por partes**: la pantalla de extracción indica «Parte 2 de 5» mientras trabaja.
- **Proveedor y API**: la extracción devuelve una lista de borradores en lugar de uno solo (**BREAKING** en el contrato interno de `/api/ai/extract`).
- **Límite explícito**: si la fuente supera el máximo procesable, se indica en lugar de truncar en silencio.

## Capabilities

### New Capabilities

Ninguna.

### Modified Capabilities

- `recipe-ingestion`: la extracción deja de asumir una sola receta y un texto corto, y la revisión pasa a ser una cola de borradores.

## Impact

- `lib/ingestion/youtube-transcript.ts`: límite de transcripción, segmentos con tiempos y capítulos.
- `lib/ai/gemini.ts` y `lib/ai/types.ts`: extracción de listas y esquema de fragmentos.
- Nuevo módulo de planificación y fusión (`lib/ingestion/chunks.ts`, `lib/recipes/merge.ts`).
- `lib/ai/handler.ts`: orquesta unidades, tolera fallos parciales y emite progreso por partes.
- `app/api/ai/extract/route.ts`: `{ recipes }` en lugar de `{ recipe }`; tiempo máximo de la ruta.
- `app/(app)/recipes/new/capture-flow.tsx`: cola de revisión y estado de finalización.
- `messages/es.json` y `messages/en.json`: textos de progreso y cola.
- Pruebas unitarias de planificación y fusión, del handler y de la revisión; prueba e2e con extracción simulada.
- Sin migración de base de datos: cada receta se guarda con el `create_recipe` actual.
