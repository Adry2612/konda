# Proposal

## Why

Konda solo entiende YouTube. Muchas recetas breves viven hoy en TikTok e Instagram, y la persona tiene que copiar el texto a mano o abandonar la captura. Admitir esas fuentes amplía la entrada sin cambiar el modelo de recetas ni la extracción estructurada.

## What Changes

- **URLs de TikTok e Instagram**: se aceptan enlaces canónicos y cortos; se resuelven con `yt-dlp` y se guarda la URL canónica como origen de la receta.
- **Transcripción con la cadena actual**: si el vídeo trae subtítulos o una descripción aprovechable, se reutilizan; si no, se descarga el audio o el archivo muxado y se transcribe con Gemini usando la clave de la persona. Sin nuevas dependencias npm y sin exigir `ffmpeg`.
- **Dos orígenes nuevos**: `source_kind` añade `tiktok` e `instagram`; el resto de la receta no cambia.
- **Reproductor integrado**: la revisión y el detalle reproducen el vídeo de TikTok con su embed oficial y el de Instagram con un reproductor nativo que carga el archivo público resuelto en el servidor, con enlace externo como alternativa. Los vídeos verticales se adaptan como los Shorts.
- **Portada de la fuente**: la tarjeta usa la miniatura del vídeo, descargada y guardada en `recipe-covers` con validación de host y tamaño; si no se puede, la tarjeta no deja un hueco roto.
- **Progreso y errores**: nueva etapa «Transcribiendo el audio» y mensajes específicos para contenido privado, login requerido, herramienta ausente o vídeo sin audio.
- **Fuera de alcance**: otras plataformas, descarga de contenido privado, gestión de cookies o login de Instagram, edición de vídeo y traducción de la transcripción.

## Capabilities

### New Capabilities

Ninguna. La ingesta social encaja en la capacidad existente de ingesta de recetas.

### Modified Capabilities

- `recipe-ingestion`: entradas admitidas, obtención de la transcripción (subtítulos, descripción o audio), progreso y errores.
- `recipe-library`: reproducción del vídeo de origen y miniatura del listado para TikTok e Instagram.

## Impact

- `lib/ingestion/source.ts`, `lib/ingestion/youtube-transcript.ts` (generalizar) y nuevo `lib/ingestion/social-video.ts`.
- `lib/ai/types.ts`, `lib/ai/gemini.ts` (`transcribeMedia`), `lib/ai/handler.ts` y `lib/schemas/recipe.ts`.
- `app/(app)/recipes/new/capture-flow.tsx`, `components/recipe/source-video.tsx`, `recipe-screen.tsx`, revisión y detalle.
- `lib/recipes/queries.ts`, `lib/recipes/youtube.ts` o nuevo `lib/recipes/video-source.ts`, `components/library/recipe-card.tsx`, `lib/media/cover-storage.ts` y `lib/media/cover-save.ts`.
- Migración de `source_kind` y sincronización de `supabase/hosted-setup.sql`.
- `messages/es.json`, `messages/en.json`, `docs/accessibility.md` y pruebas.
- `yt-dlp` ya es una dependencia del sistema; no se añaden paquetes npm. `ffmpeg` no está instalado: el diseño evitará necesitarlo.
- La transcripción de audio se envía a Gemini con la clave de la persona. Instagram puede exigir login; en ese caso se ofrecerá un error accionable y la captura por texto.
