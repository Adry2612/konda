# Design

## Context

Ver `proposal.md` - Why. El punto de partida está en `lib/ingestion/youtube-transcript.ts`, que ya obtiene metadatos con `yt-dlp --dump-json` y descarga una única pista elegida por `pickCaptionTrack`; y en `lib/ai/handler.ts`, que intenta primero el vídeo directo y solo recurre a la transcripción ante 403/400.

Restricciones relevantes:

- El endpoint `POST /api/ai/extract` responde JSON y las pruebas existentes dependen de ese contrato.
- La pista `*-orig` es la única que corresponde al audio real; las traducciones automáticas (`es`, `en`, etc.) fallan a menudo con 429.
- El campo `language` de los metadatos puede ser incorrecto (caso real: `00RriFTC-no` declara `ar` y su pista útil es `es-orig`).
- El servidor no conoce porcentajes reales de avance del modelo; solo conoce las transiciones entre sus propias fases.
- El tema exige movimiento sobrio con `prefers-reduced-motion` y textos ES/EN con paridad de claves.

## Goals / Non-Goals

**Goals:**

- Extraer recetas de vídeos cuyo idioma declarado es incorrecto y de vídeos con una pista que falla.
- Encadenar fuentes de texto antes de recurrir al vídeo directo, sin llamadas redundantes al proveedor.
- Comunicar el avance con etapas reales emitidas por el servidor, no con un temporizador inventado.
- Mantener el contrato JSON actual y la protección de la clave.

**Non-Goals:**

- Descargar y transcribir audio con un modelo de voz (requiere `ffmpeg` y otro proveedor).
- Persistir transcripciones o descripciones.
- Cambiar el esquema de datos, la autenticación o el proveedor de IA.
- Editar recetas después de extraerlas.

## Decisions

### 1. Candidatos de pista y orden de preferencia

Se sustituye `pickCaptionTrack` por `pickCaptionCandidates(metadata)`, que devuelve una lista ordenada en lugar de una única pista:

1. Pistas `*-orig`, que corresponden al audio real.
2. `es` y después `en`, incluidos sus variantes regionales (`es-*`, `en-*`).
3. El idioma declarado en los metadatos, solo si no hay nada mejor.
4. El resto, en orden alfabético para que el resultado sea determinista.

El orden no empieza por el campo `language`: así el caso `00RriFTC-no` (`language: ar`, pistas `ar`, `ar-orig`, `es`, `es-orig`) resuelve a `es-orig` y no a la pista árabe.

**Alternativas descartadas:** confiar en `language` con una lista de respaldo (mantiene el fallo original); usar siempre `es` (rompe vídeos en otros idiomas).

### 2. Reintento acotado entre candidatas

La descarga se intenta candidata a candidata, hasta un máximo de tres pistas o hasta obtener texto válido. Cada intento pide una sola pista (`--sub-langs <lang>`), evitando la ráfaga de descargas que dispara el 429. Un fallo de red o de límite de peticiones pasa a la siguiente candidata; un fallo de herramienta ausente detiene el bucle de inmediato porque no depende del vídeo.

Para que esto sea comprobable, `fetchYouTubeTranscript` acepta dependencias inyectables (`run`, `now` opcional) con el ejecutor real como valor por defecto. Las pruebas simulan 429 en la primera candidata y éxito en la segunda sin tocar la red.

### 3. Cadena de fuentes: transcripción → descripción → vídeo directo

Cambia el orden actual. Para una entrada de vídeo:

1. Se resuelve la transcripción (con reintentos).
2. Si no hay transcripción, se usa la descripción del vídeo, ya presente en los metadatos que se descargan.
3. Si tampoco hay descripción aprovechable, se envía la URL al proveedor como vídeo.

La descripción se une a la transcripción solo cuando la transcripción existe pero es muy corta; en el resto de casos se prueban como fuentes separadas para no encarecer la llamada. Cada fuente probada es, como máximo, una llamada al proveedor; si la primera devuelve `invalid_result` (texto sin receta), se pasa a la siguiente y se corta al agotar las tres.

**Alternativa descartada:** mantener el vídeo directo primero. Es más lento, está sujeto a más denegaciones del proveedor y desperdicia cuota del usuario antes de probar una vía local y fiable.

### 4. Progreso por eventos con respaldo indeterminado

`POST /api/ai/extract` admite `Accept: text/event-stream`. En ese modo responde `text/event-stream` con eventos:

- `stage`: `{ id: "captions" | "description" | "video" | "structuring" | "validating" }`
- `result`: `{ recipe }`
- `error`: `{ code }`

El núcleo de `handleAiRequest` se extrae a una función que devuelve un resultado discriminado y recibe `onStage`. El modo JSON actual la envuelve sin cambios de contrato, de modo que pruebas y consumidores previos siguen funcionando. El modo streaming mantiene `Cache-Control: no-store`, exige sesión y nunca incluye la clave ni la transcripción en los eventos.

El cliente usa `fetch` con streaming y, si no recibe eventos (servidor antiguo, proxy que bufferiza), cae a una barra indeterminada con el texto de "extrayendo", sin inventar etapas.

**Alternativa descartada:** temporizador en el cliente que simula etapas. Se ve igual de bien, pero miente: puede mostrar "leyendo la transcripción" cuando el sistema ya está llamando al modelo o ya ha fallado.

### 5. Escenas y barra

Un componente `ExtractionProgress` recibe la etapa y renderiza:

- Una escena SVG de trazo fino (1 px), sin degradados ni sombras: mortero para buscar subtítulos, cazo al fuego para leer el texto, tabla de cortar con cuchillo para estructurar y sartén para validar. La tabla de cortar es la escena principal y la única con animación de cuchillo.
- Texto de etapa en la familia monoespaciada, con `aria-live="polite"` para anunciar solo los cambios de etapa.
- Barra con `role="progressbar"`, `aria-valuemin`/`aria-valuemax` y `aria-valuetext` con el nombre de la etapa; el valor avanza por etapas (12 %, 45 %, 78 %, 95 %) y solo llega a 100 % al recibir el resultado.
- Con `prefers-reduced-motion`, las animaciones se sustituyen por una versión estática de la escena; la barra y el texto siguen actualizándose.

Las escenas viven en `components/capture/scenes/` y comparten los tokens del tema, no colores literales.

**Alternativa descartada:** rotar escenas al azar en cada captura. Distrae y desasocia la ilustración de lo que ocurre.

### 6. Códigos de error específicos

Se mantiene `youtube_unavailable` para "no hay contenido aprovechable" y se añaden `youtube_rate_limited`, `transcriber_missing` y `video_unavailable`, con estados HTTP 422 (429 para el límite) y mensajes propios en ES/EN. Cada mensaje incluye una acción: reintentar, revisar la instalación local o pegar el texto. El cliente traduce por código, como ya hace hoy; no se muestran mensajes del proveedor.

### 7. Cadena de modelos estables con razonamiento acotado

Los alias `*-latest` apuntan al modelo más nuevo, que fue precisamente el que respondió 503 de saturación; además el alias rechazó `MINIMAL`. Se elige una cadena de modelos **estables y fijados**: `gemini-3.5-flash-lite`, `gemini-3.1-flash-lite` y `gemini-3.6-flash`, medidos contra la API real (1,2 s, 1,1 s y 4,2 s respectivamente). El modelo de `GEMINI_MODEL` se prueba primero si está definido; la cadena sigue después.

Se envía `thinkingLevel: "LOW"` en los modelos 3.x (con reintento sin configuración si el modelo lo rechaza) y `thinkingBudget: 0` en los 2.5. Cada intento espera como máximo 25 s y se pasa al siguiente modelo también ante un timeout, no solo ante un 404 o un 503. La cadena se corta ante errores que ningún modelo arregla: clave inválida, permiso, cuota agotada o resultado fuera de esquema.

**Alternativas descartadas:** alias `gemini-flash-latest` (saturado y con razonamiento alto); `gemini-2.5-flash-lite` (404 para cuentas nuevas); reintentar el mismo modelo tras un 503 (gasta 90 s y no cambia nada); segundo proveedor (innecesario una vez medidos los modelos).

### 8. Una sola escena cenital

La tabla de cortar vista desde arriba es la escena constante de todas las etapas; la variante (tomate, cebolla, zanahoria) cambia con la etapa para que el cambio se perciba sin reaprender la ilustración. Se dibuja en un `viewBox` de 320×200, con la tabla ocupando el ancho, trazo principal en tinta y carmesí solo en la pulpa y el filo. El cuchillo baja en un ciclo con pausa y una rodaja se separa hacia el montón; con movimiento reducido se muestra la misma escena con la rodaja ya cortada.

**Alternativa descartada:** mantener cuatro escenas distintas (mortero, cazo, tabla y sartén). La primera impresión no era la que se pidió y el mortero se leía como un cuenco.

## Risks / Trade-offs

- **YouTube limita por IP, no por pista**: probar varias candidatas puede agravar el 429 → se limita a tres intentos, se pide una pista por ejecución y el error específico invita a reintentar después.
- **Coste de varias llamadas al proveedor**: la cadena puede consumir hasta tres llamadas por captura → la transcripción y la descripción se resuelven antes de llamar al modelo, y solo se encadenan si la anterior no produjo receta.
- **Streaming a través de proxies**: algún proxy puede bufferizar los eventos → el cliente degrada a barra indeterminada y el resultado final llega igual.
- **Animaciones en móvil**: la escena SVG animada puede costar batería → solo transformaciones y opacidad, pausa cuando la pestaña no está visible y versión estática con movimiento reducido.
- **Caducidad de la cadena**: `gemini-3.1-flash-lite` tiene fecha de cierre anunciada para 2027 → revisar la cadena antes de esa fecha y valorar leer los modelos disponibles de la API.
- **Razonamiento mínimo y calidad**: reducir el razonamiento puede empeorar la interpretación de transcripciones ambiguas → el esquema Zod sigue validando la salida y la revisión humana existe antes de guardar; si aparecen extracciones pobres, se puede subir el nivel sin tocar la interfaz.
- **Contrato de streaming nuevo**: añade superficie al endpoint → el modo JSON sigue siendo el predeterminado y las pruebas existentes no cambian.
- **Spec base pendiente**: el cambio `build-konda-mvp` está completo pero sin archivar, así que esta delta usa `ADDED Requirements`; al archivar el MVP primero, las exigencias se suman sin conflicto.

## Migration Plan

1. Archivar `build-konda-mvp` para que `openspec/specs/recipe-ingestion` exista antes de archivar este cambio.
2. Desplegar el código: el modo JSON sigue siendo el comportamiento por defecto, así que no hay migración de datos ni de clientes.
3. Verificar la captura con el vídeo `00RriFTC-no` y con un texto pegado.
4. Reversión: restaurar los archivos de ingesta y el handler; no hay datos persistidos que deshacer.

## Open Questions

Ninguna que afecte al alcance o a las pruebas.
