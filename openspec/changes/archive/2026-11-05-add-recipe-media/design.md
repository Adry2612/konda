# Design

## Context

Ver `proposal.md` - Why. La receta ya guarda `source_url` y `source_kind`, así que no hace falta tocar el esquema. El listado (`lib/recipes/queries.ts`) devuelve `sourceUrl` en cada resumen. El detalle es un componente de servidor.

## Goals / Non-Goals

**Goals:**

- Reproducir el vídeo dentro del detalle sin descargarlo ni persistir nada nuevo.
- Reconocer todos los formatos de URL de YouTube que produce la ingesta.
- Mostrar miniaturas sin introducir estados de carga complejos.

**Non-Goals:**

- Sincronizar el paso actual con un minuto del vídeo.
- Alojar copias de las miniaturas.
- Soportar TikTok o Instagram en este cambio.

## Decisions

### 1. Derivar el identificador desde la URL

`lib/recipes/youtube.ts` expone `youTubeVideoId(url)` y devuelve `null` si no reconoce el formato. Admite `youtube.com/watch?v=`, `youtube.com/shorts/<id>`, `youtube.com/embed/<id>`, `youtube.com/live/<id>`, `youtu.be/<id>` y `youtube-nocookie.com`. Se ignoran parámetros adicionales (`t`, `list`, `si`).

**Alternativas descartadas:** guardar una columna `video_id` (duplica información que ya está en la URL y obliga a migrar); confiar en la URL tal cual como `src` (YouTube no permite embeber `watch`).

### 2. Reproductor diferido y sin cookies

El detalle renderiza un iframe `https://www.youtube-nocookie.com/embed/<id>` con `loading="lazy"`, `allowFullScreen`, `referrerPolicy="strict-origin-when-cross-origin"` y un `title` traducido que nombra la receta. Se coloca a ancho completo antes de la rejilla de ingredientes y pasos, con relación 16:9.

**Alternativas descartadas:** el reproductor oficial de YouTube (más JavaScript y cookies); abrir un modal (más estado y peor en móvil).

### 3. Miniatura con reserva

La tarjeta usa `https://i.ytimg.com/vi/<id>/mqdefault.jpg` (320×180, ya 16:9) mediante `next/image`, con `sizes` para el ancho de la rejilla y `alt` con el título. Un componente cliente `VideoThumbnail` oculta la imagen si falla la carga; si no hay identificador, no se renderiza hueco. Se añade `i.ytimg.com` a `images.remotePatterns` en `next.config.ts`.

**Alternativas descartadas:** `<img>` sin optimizar (evita la configuración pero pierde el tamaño y el formato); mostrar un marcador genérico cuando no hay vídeo (el listado ya funciona sin imagen y no queremos ruido visual).

### 4. Composición de la revisión

En la revisión del borrador el reproductor reutiliza `SourceVideo`. Un Short se coloca en una columna de 320 px junto al contenido en `lg` y centrado con un máximo de 240 px en móvil; un vídeo horizontal va a ancho completo antes de la rejilla. Se detecta el vertical por la ruta `/shorts/`, que es la única señal fiable sin consultar la API.

**Alternativa descartada:** mostrar siempre el reproductor a ancho completo. Un Short ocuparía media pantalla y empujaría los ingredientes fuera de la vista.

### 5. Accesibilidad

El iframe lleva `title` con la receta y el reproductor se anuncia como región. La miniatura es decorativa respecto al enlace de la tarjeta: su `alt` nombra la receta, pero el nombre accesible del enlace sigue siendo el título. Se verifica con axe y con la revisión de teclado existente.

## Risks / Trade-offs

- **Vídeos privados o eliminados**: el iframe mostrará el aviso de YouTube → se mantiene el enlace externo y no se rompe la página.
- **Miniaturas 404**: algunas URLs no tienen `mqdefault` → el componente oculta la imagen y deja la tarjeta como hoy.
- **Privacidad**: el iframe solo se carga al abrir el detalle y desde el dominio sin cookies; no hay precarga en el listado.
- **Peso en el listado**: una imagen por tarjeta → `next/image` sirve tamaños ajustados y las tarjetas de texto no cargan nada.

## Migration Plan

Sin datos que migrar. Desplegar, comprobar una receta de YouTube y una de texto, y revertir el código si hiciera falta.
