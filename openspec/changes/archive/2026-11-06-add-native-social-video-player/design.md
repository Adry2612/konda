# Design

## Context

Ver `proposal.md` — Why.

El cambio `add-social-video-ingestion` ya introduce TikTok e Instagram, la miniatura social y un reproductor nativo solo para Instagram mediante `/api/media/video` (redirección a una URL temporal). Ese enfoque no sirve para TikTok porque su CDN devuelve 403 a peticiones directas del navegador y de Node, incluso reenviando las cabeceras que publica `yt-dlp`; `yt-dlp` descarga correctamente porque usa impersonación TLS. El detalle y la captura todavía muestran la edición de portada, y el guardado ya funciona tras aplicar la migración de `source_kind`.

Restricciones: no añadir dependencias npm, no exigir `ffmpeg`, mantener `yt-dlp` como única herramienta de extracción y no persistir vídeos en Supabase. La aplicación corre en Node, donde ya se ejecutan `yt-dlp` y las rutas de IA.

## Goals / Non-Goals

**Goals:**

- Un reproductor nativo con controles propios para TikTok e Instagram, con la estética de Konda.
- Streaming con `Range` para reproducir, avanzar y retroceder.
- Contenedor 9:16 para todos los formatos verticales y 16:9 para los horizontales.
- Quitar la edición de portada del detalle y la captura sin perder la miniatura de las tarjetas ni el póster del vídeo.
- Que un fallo de miniatura nunca impida guardar la receta.

**Non-Goals:**

- Reproductor propio para YouTube: su iframe se mantiene.
- Almacenamiento permanente de vídeos o una migración de base de datos.
- Descargar contenido privado, gestionar cookies o iniciar sesión en TikTok/Instagram.
- Reactivar la edición de portada; el código se conserva para más adelante.
- Añadir dependencias npm o exigir `ffmpeg`.

## Decisions

### 1. Una única ruta de streaming

Se sustituye `/api/media/video` por `GET /api/media/stream?url=…`:

- Exige sesión con `getCurrentUser`.
- Valida la URL con `classifySource` y solo acepta `social` de TikTok o Instagram.
- Acepta el encabezado `Range` y responde `200` o `206` con `Content-Type`, `Content-Length`, `Content-Range` y `Accept-Ranges`.
- No es un proxy abierto: el host y la plataforma se validan antes de invocar `yt-dlp`.

**Instagram**: se resuelve la URL directa con `yt-dlp` y se reenvía la petición al CDN con `fetch`, incluyendo el `Range`. El cuerpo se devuelve tal cual. No hay descarga ni almacenamiento.

**TikTok**: se resuelve el formato con `yt-dlp -j`, se descarga ese formato a un directorio temporal y se sirve el archivo con `createReadStream` y `Range`. La descarga es necesaria porque el CDN rechaza las peticiones directas; no se guarda nada en Supabase.

Alternativa descartada: mantener la redirección actual. Funciona para Instagram, pero no para TikTok, y no permite unificar el reproductor ni controlar el `Range`.

Alternativa descartada: guardar los vídeos en `recipe-covers` o en un bucket nuevo. Añade coste, límites y responsabilidad sobre contenido de terceros; queda fuera de este cambio.

### 2. Selección de formato y caché

- Formato preferido: `best[acodec!=none][vcodec^=h264]/best[acodec!=none][vcodec!=none]/best`.
- Se prefiere H.264 porque es el códec que reproducen todos los navegadores; TikTok ofrece H.265 en algunos formatos y el navegador lo rechaza.
- Se elige un único archivo muxado para no necesitar `ffmpeg`.
- Caché en memoria de diez minutos:
  - Instagram: URL directa resuelta.
  - TikTok: ruta del archivo temporal descargado.
- Al caducar una entrada de TikTok se borra su directorio temporal. La limpieza se hace al acceder a la caché; no hay un proceso en segundo plano.
- Si `yt-dlp` no puede resolver o descargar, la ruta devuelve `502` y el reproductor cae al enlace externo.

Alternativa descartada: proxy directo para TikTok reenviando las cabeceras de `yt-dlp`. Se probó y el CDN sigue devolviendo 403; la descarga con `yt-dlp` es la vía fiable.

### 3. Reproductor propio

Nuevo `components/recipe/social-video-player.tsx` para TikTok e Instagram:

- `<video>` con `controls={false}`, `playsInline`, `preload="metadata"` y `poster`.
- Controles superpuestos: play/pausa central, barra de progreso, tiempo actual/total, silencio, velocidad de reproducción, pantalla completa y enlace externo. Se ocultan mientras el vídeo se reproduce y aparecen al pasar el ratón, al enfocar o al pausar.
- Botón central de reproducción con la estética de Konda; se oculta al reproducir.
- Estados de carga y error; el error ofrece el enlace externo.
- Teclado: espacio/enter para play/pausa, flechas para avanzar/retroceder, `M` para silencio y `F` para pantalla completa.
- Etiquetas accesibles en todos los botones, `aria-valuemin/max/now` en la barra de progreso y `aria-expanded` en el menú de velocidad.
- Tokens existentes: `bg-canvas`, `border-line`, `text-ink`, `bg-accent`, `rounded-card` y `rounded-control`. Se reutilizan los iconos de `@phosphor-icons/react`, ya instalados.
- `prefers-reduced-motion` desactiva las transiciones.
- El tema por defecto es **Carmesí · negro**: controles superpuestos oscuros, texto blanco y progreso carmesí. La vista previa `/dev/player-preview` conserva las variantes Actual, Tinta, Carmesí · blanco y Carmesí · negro para comparar.

YouTube mantiene el iframe de `youtube-nocookie.com`; no se puede estilizar su interior.

Alternativa descartada: controles nativos del navegador. Se descartan porque cambian según el sistema y no encajan con la estética de la app.

### 4. Tamaño vertical unificado

- `SourceVideo` y `RecipeVideo` usan `aspect-[9/16] max-w-sm` para vertical y `aspect-video` para horizontal.
- `RecipeVideo` conserva el límite de altura basado en `100dvh` que ya usan los Shorts.
- El `<video>` usa `object-contain` para no deformar el contenido; si la proporción original no es 9:16, se letterboxea dentro del mismo contenedor.

### 5. Portadas fuera del detalle y la captura

- En `app/(app)/recipes/[id]/page.tsx` se eliminan la imagen grande, la atribución, el botón «Cambiar portada» y las variables `initialCoverChoice`/`currentCover`.
- En `app/(app)/recipes/new/capture-flow.tsx` se elimina la sección de `CoverPicker` y la asignación de `defaultCover`; se guarda con `cover = null`.
- Se mantiene `RecipeCard` con `coverUrl` y el respaldo de miniaturas de YouTube.
- Se mantiene el póster: la revisión usa `draft.sourceThumbnailUrl` y el detalle usa `recipe.coverUrl`.
- `CoverPicker`, `CoverEditor`, `cover-actions`, `cover-save` y `cover-storage` se conservan sin usar en la interfaz para retomarlos más adelante.

Alternativa descartada: borrar todo el código de portadas. El usuario quiere dejarlo para más adelante y las tarjetas siguen usando la miniatura.

### 6. Guardado resistente

`storeSourceCoverImage` se envuelve en `try/catch` para que un fallo de red, descarga o subida devuelva `null` y la receta se guarde sin portada. El guardado de una portada de banco conserva su aviso actual; la miniatura automática social no muestra aviso.

### 7. Dependencia con `add-social-video-ingestion`

Este cambio asume la captura, la miniatura y los `source_kind` de `add-social-video-ingestion`. Su delta de `recipe-library` debe archivarse antes que este o reconciliarse al archivar, porque ambos modifican la misma requirement de reproducción.

## Risks / Trade-offs

- **TikTok tarda en empezar porque descarga antes de servir** → caché de diez minutos, estado de carga en el reproductor y vídeos cortos. Si falla, enlace externo.
- **Archivos temporales en despliegues sin sistema de archivos persistente** → la aplicación ya necesita `yt-dlp` y un entorno Node; se documenta. En un entorno serverless sin FS, la ruta devuelve error y el reproductor cae al enlace externo.
- **La URL directa de Instagram caduca** → se resuelve al abrir la receta, se cachea diez minutos y no se persiste.
- **Controles propios menos accesibles que los nativos** → pruebas de teclado, foco, etiquetas y barra de progreso; se mantienen objetivos táctiles de 44 px.
- **Consumo de ancho de banda del proxy** → solo para vídeos sociales, con caché de URL/archivo y sin almacenamiento permanente.
- **Quitar la edición de portada puede limitar al usuario** → la miniatura sigue en tarjetas y póster; el código queda listo para reactivarla.
- **Conflicto de deltas con `add-social-video-ingestion`** → archivar primero ese cambio o revisar la requirement al archivar este.
- **Uso de contenido de terceros** → se reproduce el archivo público servido por la plataforma, no se descarga de forma permanente ni se rehostea.

## Migration Plan

1. Implementar la ruta de streaming y el reproductor; mantener el iframe de YouTube.
2. Cambiar `SourceVideo` para usar `/api/media/stream` en TikTok e Instagram y eliminar `/api/media/video`.
3. Quitar la UI de portadas del detalle y la captura; conservar el guardado automático de la miniatura social y el póster.
4. Verificar con un TikTok y un Instagram públicos, incluidos reproducción, pausa, seek, silencio y pantalla completa a 375 px y 1280 px.
5. Rollback: revertir el componente y la ruta; las recetas guardadas conservan su URL y el enlace externo sigue funcionando.

## Open Questions

Ninguna que cambie el alcance. Si una plataforma deja de ofrecer un formato compatible, el reproductor cae al enlace externo y se documenta en la verificación con contenido real.
