# Proposal

## Why

La reproducción social actual es inconsistente: el embed de Instagram es una tarjeta de vista previa que abre Instagram al pulsar y muestra perfil, likes y pie; el embed de TikTok muestra su propia interfaz y el aviso de cookies; y los formatos verticales no comparten el tamaño de los Shorts. Además, la edición de portada en el detalle y en la captura añade ruido antes de que esa función esté lista.

## What Changes

- **Reproductor nativo para TikTok e Instagram**: ambos se reproducen con un `<video>` controlado por la app, con play/pausa, progreso, tiempo, silencio y pantalla completa, usando los tokens visuales de Konda.
- **Streaming con `Range`**: una ruta autenticada resuelve el archivo público y permite avanzar y retroceder. Instagram se sirve mediante proxy directo al CDN; TikTok se descarga con `yt-dlp` a una caché temporal de diez minutos porque su CDN rechaza las peticiones directas del navegador.
- **Formato vertical unificado**: Shorts, TikTok e Instagram usan el mismo contenedor 9:16; los vídeos horizontales usan 16:9. La miniatura se mantiene como póster del reproductor.
- **Portadas fuera del detalle y la captura**: se retiran la imagen grande, la atribución y el botón «Cambiar portada» del detalle, y el selector de portada de la revisión. La miniatura sigue en las tarjetas de la biblioteca y como póster; el código de portadas se conserva para retomarlo más adelante.
- **Guardado más resistente**: un fallo al descargar o subir la miniatura nunca impedirá guardar la receta.
- **Sin almacenamiento permanente de vídeo, sin nuevas dependencias npm y sin `ffmpeg`**.

## Capabilities

### New Capabilities

Ninguna. La reproducción sigue perteneciendo a la biblioteca de recetas.

### Modified Capabilities

- `recipe-library`: la reproducción del vídeo de origen pasa a ser nativa para TikTok e Instagram, con el mismo formato vertical que los Shorts y enlace externo como respaldo.

## Impact

- Nuevos: `app/api/media/stream/route.ts`, `lib/ingestion/video-stream.ts` y `components/recipe/social-video-player.tsx`.
- Modificados: `components/recipe/source-video.tsx`, `components/recipe/recipe-screen.tsx`, `app/(app)/recipes/[id]/page.tsx`, `app/(app)/recipes/new/capture-flow.tsx`, `app/(app)/recipes/new/actions.ts` y pruebas de componente, ruta y detalle.
- Documentación: `docs/accessibility.md`, `docs/security.md` y artefactos de OpenSpec.
- Depende de `add-social-video-ingestion`, que ya introduce TikTok e Instagram. Su delta de `recipe-library` debe archivarse antes que este cambio o reconciliarse al archivar.
- La caché temporal de TikTok vive en el sistema de archivos temporal y se borra a los diez minutos; no se persiste en Supabase ni se añade una migración.
