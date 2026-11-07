# Tasks

## 1. Selección y reintento de pistas de transcripción

- [x] 1.1 Sustituir `pickCaptionTrack` por `pickCaptionCandidates`, que devuelve una lista ordenada: `*-orig` primero, luego `es`, después `en` y el resto en orden alfabético, deduplicando manuales sobre automáticas; verificar con pruebas unitarias que el fixture `language: "ar"` con pistas `ar`, `ar-orig`, `es`, `es-orig` resuelve a `es-orig` y que `es` gana a `en`.
- [x] 1.2 Reestructurar la descarga para probar candidatas de una en una hasta obtener texto válido, con un máximo de tres intentos, y detener el bucle de inmediato ante `tool_missing`; verificar con un ejecutor inyectado que simula 429 en la primera candidata y éxito en la segunda, y que no se lanza un cuarto intento.
- [x] 1.3 Exponer la descripción del vídeo como fuente de texto alternativa cuando no hay transcripción o esta es demasiado corta, conservando el límite de caracteres; verificar con pruebas unitarias de metadatos con y sin descripción y con una transcripción por debajo del umbral.
- [x] 1.4 Actualizar `tests/unit/youtube-transcript.test.ts` con los escenarios anteriores y un fixture de los metadatos reales de `https://www.youtube.com/shorts/00RriFTC-no`; verificar con `npm run test -- youtube-transcript`.

## 2. Cadena de respaldo y errores específicos

- [x] 2.1 Añadir los códigos `youtube_rate_limited`, `transcriber_missing` y `video_unavailable` al catálogo de errores con su estado HTTP y mantener `youtube_unavailable` para "sin contenido aprovechable"; verificar con pruebas del handler que cada código devuelve su estado y que ningún mensaje incluye texto del proveedor.
- [x] 2.2 Reordenar la extracción de vídeo a transcripción → descripción → vídeo directo, con como máximo una llamada al proveedor por fuente y corte al obtener receta válida; verificar con un proveedor simulado que cuenta llamadas en los casos de transcripción disponible, solo descripción y ninguna fuente.
- [x] 2.3 Traducir los nuevos errores en `messages/es.json` y `messages/en.json` con una acción siguiente por caso (reintentar, revisar la instalación local o pegar el texto); verificar con la prueba de paridad de claves y una prueba de componente que cada código muestra un texto distinto.

## 3. Progreso por eventos en la API

- [x] 3.1 Extraer el núcleo de `handleAiRequest` a una función que devuelve un resultado discriminado y acepta `onStage`, dejando el modo JSON como envoltorio sin cambios de contrato; verificar que las pruebas existentes de `tests/unit/ai-handler.test.ts` siguen pasando sin editarlas.
- [x] 3.2 Emitir las etapas `captions`, `description`, `video`, `structuring` y `validating` desde el núcleo en el orden real de ejecución; verificar con una prueba que la secuencia de etapas de una captura con transcripción no incluye `video` y que la de una sin texto sí lo incluye.
- [x] 3.3 Implementar la respuesta `text/event-stream` en `app/api/ai/extract/route.ts` cuando la petición envía `Accept: text/event-stream`, con eventos `stage`, `result` y `error`, manteniendo `Cache-Control: no-store`, la exigencia de sesión y la clave fuera de cualquier evento; verificar con una prueba que lee el flujo completo y comprueba el orden y que la clave no aparece en el cuerpo.
- [x] 3.4 Confirmar que el modo JSON sigue siendo el predeterminado y que los códigos de error viajan igual en ambos modos; verificar con una prueba que compara ambos modos para el mismo fallo.

## 4. Pantalla de progreso de la captura

- [x] 4.1 Crear `components/capture/extraction-progress.tsx` con la barra, el texto de etapa anunciado con `aria-live="polite"` y `role="progressbar"` con `aria-valuetext`, avanzando por etapas y llegando al 100 % solo con el resultado; verificar con pruebas de componente que el valor nunca alcanza el máximo antes del resultado.
- [x] 4.2 Dibujar las cuatro escenas SVG (mortero, cazo, tabla de cortar con cuchillo y sartén) con trazo de 1 px y solo tokens del tema, mapeadas de forma determinista a cada etapa; verificar con una prueba de que cada etapa renderiza su escena y de que no se usan colores literales ni degradados.
- [x] 4.3 Respetar `prefers-reduced-motion`: escena estática sin animación y barra y texto operativos; verificar con una prueba que simula movimiento reducido y comprueba que no se aplican animaciones.
- [x] 4.4 Integrar el progreso en `capture-flow.tsx` para vídeo y texto, consumiendo el flujo de eventos y degradando a barra indeterminada si la respuesta no es un flujo; verificar con pruebas de componente que un cambio de etapa actualiza escena y texto, y que un error retira el progreso y muestra reintento.
- [x] 4.5 Añadir los textos de etapas y del estado indeterminado en ES/EN y revisar la vista a 375 px; verificar con la prueba de paridad de claves y una comprobación de que no hay desbordamiento horizontal.

## 5. Integración y documentación

- [x] 5.1 Ejecutar la captura real con `https://www.youtube.com/shorts/00RriFTC-no` contra la app en local y comprobar que se crea un borrador con la URL como origen; registrar el resultado y, si YouTube limita la petición, anotar el código de error observado.
- [x] 5.2 Actualizar `docs/ai-provider.md` con la cadena transcripción → descripción → vídeo y `README.md` con el diagnóstico de 429 y de `yt-dlp` ausente; verificar ejecutando los comandos de comprobación tal como quedan escritos.
- [x] 5.3 Documentar la pantalla de progreso y su comportamiento con movimiento reducido en `docs/accessibility.md`; verificar que la descripción coincide con lo que muestra la app.
- [x] 5.4 Ejecutar `npm run lint`, `npm run typecheck` y `npm run test` y corregir los fallos; verificar que la suite termina en verde.
- [x] 5.5 Revisar `tests/e2e/ingestion.spec.ts` y ajustarlo si el nuevo flujo de progreso rompe selectores; verificar con `npm run test:e2e` contra Supabase local o documentar por qué no se pudo ejecutar.

## Workflow follow-up

- Archivar primero `build-konda-mvp` para que exista la spec base de `recipe-ingestion`.
- Archivar este cambio y comprobar que las nuevas exigencias se integran sin duplicar las existentes.
- Verificar que `openspec validate --strict` sigue pasando tras el archivado.

## 6. Modelo de IA y tiempos de espera

- [x] 6.1 Reducir el razonamiento del modelo en la extracción (`thinkingLevel` bajo con Gemini 3 y presupuesto cero con Gemini 2.5, con reintento sin configuración si el modelo lo rechaza) y fijar un tiempo de espera de 25 s por intento; verificar con pruebas unitarias que la configuración enviada corresponde al modelo.
- [x] 6.2 Usar una cadena de modelos estables (`gemini-3.5-flash-lite`, `gemini-3.1-flash-lite`, `gemini-3.6-flash`) y devolver `model_unavailable` si ninguno existe; verificar con un cliente simulado que la segunda llamada usa el siguiente modelo de la cadena.
- [x] 6.3 Registrar el modelo y el motivo en los fallos 5xx, manteniendo la clave fuera del log; verificar con una prueba que la línea de error incluye el modelo y no la clave.
- [x] 6.4 Añadir mensajes propios para `provider_unavailable` y `model_unavailable` en ES/EN y en la captura; verificar con la prueba de paridad y una prueba de componente por código.
- [x] 6.7 Medir los modelos candidatos contra la API real y fijar la cadena con los que responden 200 (`gemini-3.5-flash-lite` 1,2 s, `gemini-3.1-flash-lite` 1,1 s, `gemini-3.6-flash` 4,2 s); verificar que los alias `*-latest` y `gemini-3.8-flash` respondieron 503 y que `gemini-2.5-flash-lite` respondió 404.
- [x] 6.6 Pasar al siguiente modelo de la cadena ante 503, 404 o timeout, sin reintentar el mismo modelo, y detener la cadena ante clave inválida, permiso, cuota o resultado inválido; verificar con un cliente simulado los casos de 503, timeout, 401 y resultado inválido.
- [x] 6.5 Actualizar el modelo por defecto en `.env.example`, `README.md` y `docs/ai-provider.md`, incluido el diagnóstico de 503, 404 de modelo y timeout; verificar ejecutando los comandos tal como quedan escritos.

## 7. Rediseño cenital de la escena de progreso

- [x] 7.1 Sustituir las escenas por una única tabla de cortar vista desde arriba, con cuchillo de chef, tabla grande, veta de madera y variante de alimento por etapa; verificar con pruebas de componente que todas las etapas muestran `data-scene="board"` y su variante.
- [x] 7.2 Animar el corte con pausas y una rodaja que se separa, con versión estática en movimiento reducido; verificar con pruebas de que no hay animación con la preferencia activa.
- [x] 7.3 Revisar la pantalla a 375 px y a 1280 px con una captura real y confirmar que no hay desbordamiento; adjuntar la captura al resumen de la tarea.
- [x] 7.4 Actualizar `docs/accessibility.md` con la escena cenital y su comportamiento con movimiento reducido; verificar que la descripción coincide con la pantalla.
