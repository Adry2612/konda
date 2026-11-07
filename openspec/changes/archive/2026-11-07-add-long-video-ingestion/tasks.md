# Tasks

## 1. Transcripción y planificación

- [x] 1.1 Ampliar `lib/ingestion/youtube-transcript.ts` para conservar tiempos y capítulos, elevar el límite a 160.000 caracteres y dejar de truncar en silencio; añadir `parseVttSegments` manteniendo `parseVtt` como envoltorio.
- [x] 1.2 Crear `lib/ingestion/chunks.ts` con `planExtractionUnits`: capítulos cuando existan, fragmentos con solape y corte por frase si no, agrupación hasta 12 unidades y marca `truncated`.
- [x] 1.3 Añadir pruebas de planificación: vídeo corto, con capítulos, sin capítulos, frase no partida, solape, tope de unidades y fuente truncada.

## 2. Fragmentos y fusión

- [x] 2.1 Definir `recipeFragmentSchema` y `fragmentListResponseSchema` en `lib/schemas/recipe.ts`, con `firstStep` relativo al fragmento y campos opcionales.
- [x] 2.2 Crear `lib/recipes/merge.ts` con `mergeRecipeFragments`: normalización y similitud de títulos, unión de ingredientes, pasos y etiquetas, desplazamiento de `firstStep`, valores por defecto y validación final.
- [x] 2.3 Añadir pruebas de fusión: receta partida en dos fragmentos, títulos parecidos, recetas distintas, ingrediente repetido, pasos duplicados y fragmento inválido descartado.

## 3. Proveedor y orquestación

- [x] 3.1 Cambiar `AiProvider.extractRecipe` por `extractRecipes` y adaptar `lib/ai/gemini.ts` para devolver listas de borradores completos o fragmentos según la entrada.
- [x] 3.2 Actualizar `lib/ai/handler.ts` para planificar unidades, extraer secuencialmente, emitir progreso por partes, fusionar fragmentos y tolerar fallos parciales con avisos `partial`/`truncated`.
- [x] 3.3 Cambiar `/api/ai/extract` a `{ recipes, warnings? }` y declarar `maxDuration`; actualizar `lib/ai/example-provider.ts` y las pruebas del handler, incluidas las de fallo parcial y todas las partes fallidas.
- [x] 3.4 Extender el evento SSE `stage` con `part` y `total` y reflejarlo en `ExtractionProgress` con el texto «Parte N de M» y el tramo de barra correspondiente.

## 4. Revisión secuencial

- [x] 4.1 Sustituir el borrador único de `CaptureFlow` por una cola con índice, guardadas y descartadas; guardar y descartar avanzan al siguiente.
- [x] 4.2 Mostrar «Receta N de M» cuando haya varias y el resumen final con guardadas, descartadas y enlaces a biblioteca y nueva captura.
- [x] 4.3 Mantener el comportamiento actual de una sola receta y mostrar los avisos `partial`/`truncated` sin bloquear el guardado.
- [x] 4.4 Añadir pruebas de componente: guardar y avanzar, descartar y avanzar, fin de cola, guardado único y aviso de fallo parcial.

## 5. Textos y accesibilidad

- [x] 5.1 Añadir en `messages/es.json` y `messages/en.json` los textos de posición de receta, progreso por partes, resumen final y avisos de procesamiento parcial o truncado.
- [x] 5.2 Actualizar `docs/accessibility.md` con el anuncio de posición, los avisos y el resumen final.

## 6. Verificación

- [x] 6.1 Ejecutar una extracción simulada con una transcripción de más de 30.000 caracteres y comprobar que se procesa por partes y llegan todas las recetas.
- [x] 6.2 Revisar a 375 px y 1280 px la cola de revisión, los avisos y el resumen final sin desbordamiento.
- [x] 6.3 Ejecutar `npm run lint`, `npm run typecheck`, `npm run test` y `npm run build`.
