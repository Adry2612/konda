# Design

## Context

Ver `proposal.md` — Why.

La captura solo clasifica YouTube y texto. TikTok e Instagram se detectan como «social» y se rechazan. `lib/ingestion/youtube-transcript.ts` ya usa `yt-dlp` para metadatos, subtítulos y descripción, y el proveedor Gemini ya recibe texto y puede recibir audio o vídeo. La base solo admite `source_kind` `youtube` y `text`. El detalle usa un iframe de YouTube y las tarjetas usan la miniatura de YouTube o una portada guardada.

`yt-dlp` está instalado. `ffmpeg` no está instalado, así que el diseño no puede depender de él para extraer audio.

## Goals / Non-Goals

**Goals:**

- Añadir TikTok e Instagram sin duplicar el pipeline de extracción.
- Obtener texto incluso sin subtítulos, transcribiendo el audio con la clave de IA de la persona.
- Mantener la URL canónica y el origen correcto en la base.
- Mostrar un reproductor integrado cuando la plataforma lo permita y un enlace externo siempre.
- Reutilizar la portada y el almacenamiento existentes para la miniatura social.

**Non-Goals:**

- Otras plataformas distintas de TikTok e Instagram.
- Gestionar login, cookies o cuentas de Instagram/TikTok.
- Descargar contenido privado o saltar restricciones de la plataforma.
- Editar, recortar o traducir el vídeo o la transcripción.
- Añadir un servicio de transcripción distinto de Gemini o una dependencia npm nueva.

## Decisions

### 1. Clasificación y URL canónica

`lib/ingestion/source.ts` amplía `SourceClassification` con `tiktok` e `instagram`. Acepta los hosts habituales y los enlaces cortos (`vm.tiktok.com`, `vt.tiktok.com`, `instagr.am`). La clasificación no intenta resolver el enlace; solo valida la plataforma.

La resolución real la hace `yt-dlp` en el servidor. El handler toma `webpage_url` (o `original_url`) de los metadatos y lo guarda como `sourceUrl`; el `sourceKind` del borrador se fija a `tiktok` o `instagram`. Así el detalle y la biblioteca trabajan siempre con una URL canónica, incluso si la persona pegó un enlace corto.

`source_kind` añade `tiktok` e `instagram` con una migración aditiva. `create_recipe` no cambia: sigue haciendo el cast del valor recibido. El esquema Zod del borrador amplía su enum.

Alternativa descartada: guardar la URL corta. Obligaría a resolverla en cada vista y rompería la detección de duplicados.

### 2. Una transcripción, tres fuentes

Se generaliza el módulo de transcripción a `lib/ingestion/video-transcript.ts` (manteniendo las piezas de YouTube que ya funcionan):

1. **Subtítulos**: se reutilizan `pickCaptionCandidates`, la preferencia por la pista original y la cascada de candidatas. Para TikTok/Instagram, `yt-dlp` expone subtítulos cuando existen.
2. **Descripción**: si no hay subtítulos utilizables y la descripción tiene contenido suficiente (texto real tras retirar hashtags, menciones, enlaces y emojis), se usa la descripción.
3. **Audio**: si no hay texto, se descarga un archivo con audio y se transcribe con el proveedor de IA. El resultado se trata como texto de origen y sigue el pipeline normal de extracción y fusión.

El tipo de transcripción añade `source: "audio"`. El handler conserva la llamada directa al vídeo para YouTube cuando no hay texto; para TikTok/Instagram la última vía es el audio, porque el proveedor no puede analizar una URL social directamente.

Alternativa descartada: pedir a Gemini que analice directamente la URL de TikTok/Instagram. El proveedor no tiene acceso fiable a esas URLs y se perdería el control de tamaño y formato.

### 3. Descarga sin `ffmpeg`

`yt-dlp` descarga un único archivo con audio:

- Se prefiere audio-only (`bestaudio[ext=m4a]`, `bestaudio[ext=mp3]`).
- Si no existe, se elige un formato muxado con audio y vídeo (`best[acodec!=none][vcodec!=none]`), que suele ser MP4 en TikTok/Instagram.
- Nunca se pide a `yt-dlp` que fusione pistas separadas: eso exigiría `ffmpeg`, que no está instalado.

El archivo se guarda en un directorio temporal, se lee como bytes y se borra. Se limita el tamaño (20 MB para envío inline; hasta 100 MB con la Files API de Gemini). Si la plataforma solo ofrece pistas separadas o el archivo supera el límite, se devuelve un error accionable y se ofrece pegar el texto.

Alternativa descartada: instalar `ffmpeg` o añadir una dependencia de audio. Rompe la instalación actual y añade un requisito que el usuario no pidió.

### 4. Contrato del proveedor: `transcribeMedia`

`AiProvider` gana:

```ts
transcribeMedia(
  input: { data: Uint8Array; mimeType: string },
  apiKey: string,
): Promise<string>;
```

Gemini usa `createPartFromBase64` para archivos pequeños y `ai.files.upload` + `createPartFromUri` para los grandes. El prompt pide una transcripción literal, sin resumen, conservando ingredientes, cantidades y tiempos. La respuesta es texto plano; el handler la pasa al mismo pipeline que una transcripción de subtítulos.

La transcripción tiene su propio tiempo máximo (120 s) y usa la cadena de modelos existente. Si un modelo rechaza el audio, se prueba el siguiente; si ninguno puede, se devuelve `provider_unavailable` o `timeout`, que el handler convierte en un error de transcripción accionable.

La clave de IA sigue viajando en la cabecera `x-ai-key`; el audio se envía al mismo proveedor que ya recibe las transcripciones. Se añade una nota breve en la captura indicando que, si no hay subtítulos, el audio se envía al proveedor para transcribirlo.

### 5. Progreso y errores

`ExtractionStage` añade `transcribing`. El handler emite esa etapa justo antes de descargar/transcribir el audio. La interfaz reutiliza la escena de vídeo y muestra el texto «Transcribiendo el audio»; la barra no llega al final hasta que hay resultado.

Los errores nuevos se modelan como códigos:

- `social_login_required`: Instagram/TikTok exige login o cookies.
- `social_unavailable`: vídeo privado, eliminado o bloqueado geográficamente.
- `media_unavailable`: no se pudo descargar un archivo con audio o supera el límite.
- `transcription_failed`: el proveedor no pudo transcribir el audio.
- `transcription_empty`: el audio no contiene voz aprovechable.

La captura traduce cada uno a un mensaje y a la acción «Pegar la receta como texto»; nunca se muestra un detalle interno del proveedor. `source_kind` desconocido se trata como origen no reproducible, sin romper la pantalla.

### 6. Reproductor integrado

Se sustituye el helper específico de YouTube por `lib/recipes/video-source.ts`:

```ts
type VideoSource = {
  platform: "youtube" | "tiktok" | "instagram";
  id: string;
  embedUrl: string;
  externalUrl: string;
  portrait: boolean;
};
```

- YouTube: `youtube-nocookie.com/embed/{id}`; Shorts en vertical.
- TikTok: `tiktok.com/embed/v2/{id}`; vertical.
- Instagram: `instagram.com/{p|reel|tv}/{shortcode}/embed/` solo como URL canónica; la reproducción no usa el iframe.

`SourceVideo` pinta un iframe con `title`, `loading="lazy"`, `allowFullScreen` y `referrerPolicy` para YouTube y TikTok. Para Instagram pinta un `<video>` nativo con controles, `playsInline`, `preload="metadata"` y nombre accesible. El `src` apunta a `/api/media/video?url=…`: una ruta de servidor que exige sesión, valida que la URL sea de Instagram y resuelve con `yt-dlp -g` un archivo público del CDN. El navegador reproduce ese archivo desde la plataforma; el servidor no lo descarga ni lo almacena y la URL directa, que caduca, no se persiste. Si no se puede resolver o cargar, se muestra el enlace externo.

El embed oficial de Instagram es una tarjeta de vista previa que abre Instagram al pulsar y muestra perfil, likes y pie. Por eso no sirve para el objetivo de ver el vídeo dentro de la app. La ruta de reproducción prefiere un formato H.264 compatible con todos los navegadores y mantiene una caché en memoria de diez minutos para no ejecutar `yt-dlp` en cada carga.

Todos los formatos verticales (Shorts, TikTok e Instagram) comparten el contenedor 9:16; los horizontales usan 16:9. La revisión y el detalle comparten el componente; `RecipeVideo` sigue gestionando el tamaño y la composición.

TikTok puede instalar cookies desde su embed; no existe una alternativa sin cookies equivalente a `youtube-nocookie`. Se mantiene siempre el enlace externo y se documenta en accesibilidad y privacidad.

### 7. Miniatura social

`yt-dlp` devuelve `thumbnail` (o la mejor de `thumbnails`). El handler la adjunta al borrador como `sourceThumbnailUrl`, fuera del esquema que ve Gemini. Al guardar, si no hay una portada elegida explícitamente:

1. Se valida que la URL sea `https` y pertenezca a un host permitido de TikTok/Instagram (`*.tiktokcdn.com`, `*.tiktokcdn-eu.com`, `*.tiktokcdn-us.com`, `*.cdninstagram.com`, `*.fbcdn.net`; TikTok devuelve a menudo el CDN `tiktokcdn-eu.com`).
2. Se descarga con el helper existente, con límite de tamaño y tipo JPEG/PNG.
3. Se sube a `recipe-covers/{user}/{recipe}.jpg` y se guarda `cover_path`, reutilizando la portada de la biblioteca y del detalle.

Si la miniatura falla, la receta se guarda sin portada y la tarjeta no muestra hueco roto. No se añade una columna nueva ni se depende de un CDN externo en la vista.

Alternativa descartada: usar la URL remota directamente en `next/image`. Obliga a abrir patrones de CDN cambiantes y deja la tarjeta dependiente de enlaces externos.

### 8. Compatibilidad y datos

La migración solo añade valores al enum `source_kind`. Las recetas antiguas siguen siendo `youtube` o `text` y no cambian. El rollback consiste en dejar de aceptar las nuevas entradas; las recetas ya guardadas conservan su URL y se muestran con enlace externo si el código nuevo no está presente.

## Risks / Trade-offs

- **Instagram exige login con frecuencia** → el sistema no gestiona cookies; se muestra un error específico y se ofrece pegar el texto. Se probará con contenido público y se documentará el límite.
- **`yt-dlp` puede necesitar `ffmpeg` para algunos formatos** → se eligen formatos muxados o audio-only; si no hay, error accionable. No se instala `ffmpeg`.
- **El audio puede superar el límite inline** → se usa la Files API hasta 100 MB; por encima, error y texto.
- **La transcripción de audio añade coste y latencia** → solo se ejecuta cuando no hay subtítulos ni descripción; tiene su propio tiempo máximo y no bloquea la extracción si falla.
- **El embed de TikTok puede instalar cookies** → se usa el embed oficial, se mantiene el enlace externo y se documenta la diferencia con YouTube. Instagram no usa embed: reproduce el archivo público desde el CDN.
- **La URL directa de Instagram caduca** → se resuelve con `yt-dlp` al abrir la receta, se cachea diez minutos y, si falla, se ofrece el enlace externo. No se persiste ninguna URL temporal.
- **El modelo puede no aceptar audio** → se prueba la cadena existente y se devuelve un error claro; se verificará con la clave real antes de dar la tarea por buena.
- **El audio es contenido no confiable** → el prompt de transcripción solo transcribe y el pipeline de extracción sigue validando el JSON y los datos; no se ejecutan instrucciones del audio.

## Migration Plan

1. Aplicar la migración que añade `tiktok` e `instagram` a `public.source_kind` y sincronizar `hosted-setup.sql`.
2. Desplegar primero la lectura tolerante (source kinds desconocidos como enlace externo) y después la captura.
3. Verificar con una receta TikTok y otra Instagram reales, con y sin subtítulos, y con una receta de audio transcrito.
4. Rollback: dejar de aceptar las nuevas URLs; las recetas guardadas se muestran con enlace externo.

## Open Questions

Ninguna que cambie el alcance. La disponibilidad de audio en la cadena de modelos se verifica en las tareas de prueba con contenido real. La reproducción de Instagram usa el archivo público que sirve la plataforma; si una publicación exige login o ya no está disponible, la interfaz cae al enlace externo.
