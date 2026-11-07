# Proposal

## Why

Las recetas nacen de un vídeo, pero al abrir la receta solo queda un enlace externo: hay que salir de Konda para comprobar un detalle de la técnica. Además, la biblioteca es una lista de títulos y tiempos; una miniatura del vídeo permite reconocer la receta de un vistazo, que es como la persona la recuerda.

## What Changes

- **Reproducción integrada del vídeo de origen** en la pantalla de la receta, sin salir de la app. Se admiten las formas habituales de YouTube: `watch`, `shorts`, `youtu.be`, `embed` y `live`.
- **Vídeo también durante la revisión del borrador**, antes de guardar: los Shorts se colocan al lado del contenido y los vídeos horizontales a ancho completo.
- **Miniatura del vídeo en las tarjetas de la biblioteca**, con una imagen de reserva cuando la receta viene de texto o no tiene miniatura.
- **Sin cambios de esquema**: la URL de origen ya se guarda. El identificador del vídeo se deriva de ella.
- El reproductor usa `youtube-nocookie.com`, carga en diferido y mantiene el enlace externo como alternativa.

Fuera de alcance: descargar el vídeo, marcar tiempos en los pasos, miniaturas propias alojadas y reproducción de otras plataformas (TikTok o Instagram llegan en un cambio posterior).

## Capabilities

### New Capabilities

Ninguna.

### Modified Capabilities

- `recipe-library`: el detalle incorpora el vídeo de origen reproducible y el listado muestra la miniatura del vídeo.
- `recipe-ingestion`: la revisión del borrador muestra el vídeo del que se extrajo, adaptando la composición al formato.

## Impact

- **Código**: `lib/recipes/youtube.ts` (nuevo, derivación de identificadores), `app/(app)/recipes/[id]/page.tsx`, un componente de reproductor en `components/library/` o `components/recipe/`, `components/library/recipe-card.tsx`, `next.config.ts` (dominio de miniaturas) y `messages/{es,en}.json`.
- **Datos**: ninguno; no hay migración.
- **Dependencias**: ninguna nueva.
- **Privacidad**: se usa el dominio `youtube-nocookie.com` y el iframe no se carga hasta que la receta se muestra.
- **Rendimiento**: las miniaturas se sirven desde `i.ytimg.com` con `next/image`; el iframe es diferido.
