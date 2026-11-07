# Proveedores de IA

Konda no llama a un modelo desde el navegador. El navegador guarda la clave del usuario y la envía en cada petición; una server route la usa y la descarta. Este documento describe el contrato, cómo añadir un proveedor y qué garantías existen sobre la clave.

## Contrato

```ts
export interface AiProvider {
  readonly id: string;
  validateKey(apiKey: string): Promise<void>;
  extractRecipes(input: ExtractInput, apiKey: string): Promise<RecipeDraft[]>;
  extractRecipeFragments(
    input: ExtractInput,
    apiKey: string,
  ): Promise<RecipeFragment[]>;
  suggestSubstitutions(
    input: SubstitutionInput,
    apiKey: string,
  ): Promise<Substitution[]>;
  inferPairingProfile(
    input: PairingProfileInput,
    apiKey: string,
  ): Promise<DishProfile>;
  narrateRecipe(
    input: NarrationInput,
    apiKey: string,
  ): Promise<StyledRecipe>;
  transcribeMedia(
    input: TranscriptionInput,
    apiKey: string,
  ): Promise<string>;
}
```

`ExtractInput` admite `youtube`, `social` (TikTok o Instagram) y `text`. `TranscriptionInput` transporta bytes de audio o vídeo y su MIME.

Tipos en `lib/ai/types.ts`, esquema de receta en `lib/schemas/recipe.ts`.

- `validateKey` debe hacer una llamada baratísima (por ejemplo, leer el modelo) y lanzar un error tipado si la clave no sirve.
- `extractRecipes` recibe un vídeo o un texto y devuelve los borradores ya validados. Si el modelo incumple el esquema, se lanza `invalid_result`.
- `suggestSubstitutions` devuelve como máximo 8 sugerencias. El resultado se presenta como propuesta; nunca se aplica a la receta.
- `inferPairingProfile` devuelve solo el perfil gustativo del plato (`DishProfile`), no bebidas ni marcas. El motor determinista de `lib/pairings/engine.ts` elige los estilos. Si un campo no se puede inferir, se usa 2 (neutro).
- `narrateRecipe` devuelve la capa `styled` del modo de chef; nunca sustituye los pasos originales.
- `transcribeMedia` recibe audio o vídeo descargado y devuelve texto plano. No resume ni interpreta; el audio se envía al mismo proveedor que recibe las transcripciones y se descarta al terminar la petición.

Los errores se expresan con `AiProviderError` y estos códigos:

| Código | Significado | HTTP |
| --- | --- | --- |
| `unsupported_provider` | No hay fábrica registrada para ese id | 400 |
| `invalid_key` | El proveedor rechaza la clave | 401 |
| `quota_exceeded` | Cuota agotada | 429 |
| `provider_unavailable` | Fallo del proveedor | 502 |
| `timeout` | Sin respuesta dentro del límite | 504 |
| `invalid_result` | JSON o esquema inválido | 422 |
| `social_login_required` | La plataforma social exige login o cookies | 422 |
| `social_unavailable` | El vídeo social es privado, ha desaparecido o está bloqueado | 422 |
| `media_unavailable` | No se pudo descargar un archivo con audio | 422 |
| `transcription_failed` | El proveedor no pudo transcribir el audio | 503 |
| `transcription_empty` | El audio no contiene voz aprovechable | 422 |

## Cómo añadir un proveedor

1. Crea `lib/ai/<proveedor>.ts` con una función `create<Proveedor>Provider(deps)` que devuelva `AiProvider`.
2. Valida la respuesta con Zod antes de devolverla. No confíes en el JSON del modelo.
3. Registra la fábrica:

```ts
registerProvider("mi-proveedor", () => createMiProveedorProvider());
```

El registro vive en `lib/ai/registry.ts` y se inicializa en `lib/ai/index.ts`. Ningún proveedor desconocido toca la red: el handler responde `400 unsupported_provider`.

4. Si la interfaz debe ofrecer un selector, añade el id a las opciones de la pantalla de ajustes. La cabecera `x-ai-provider` ya transporta el id elegido.

## Ejemplo completo

El archivo `lib/ai/example-provider.ts` contiene una implementación ficticia que compila con el resto del proyecto. Se incluye aquí como referencia:

```ts
import type { AiProvider } from "@/lib/ai/types";

export function createExampleProvider(): AiProvider {
  return {
    id: "example",
    async validateKey(apiKey) {
      if (!apiKey.startsWith("demo_")) {
        throw new Error("Clave de ejemplo inválida");
      }
    },
    async extractRecipes(input) {
      return [
        {
          // ... RecipeDraft válido ...
          sourceUrl: input.kind === "text" ? null : input.url,
          sourceKind: input.kind === "social" ? input.platform : input.kind,
        } as RecipeDraft,
      ];
    },
    async extractRecipeFragments() {
      return [];
    },
    async suggestSubstitutions() {
      return [];
    },
    async inferPairingProfile() {
      return {
        weight: 2,
        fat: 2,
        acidity: 2,
        sweetness: 2,
        spice: 2,
        umami: 2,
        smoke: 2,
        salt: 2,
        sauce: false,
        protein: "none",
        course: "main",
        temperature: "hot",
        cuisine: null,
      };
    },
    async narrateRecipe(input) {
      return {
        mode: input.mode,
        closing: "¡Servicio listo!",
        steps: input.recipe.steps.map((step) => ({
          speaker: "sydney" as const,
          instruction: step.instruction,
        })),
      };
    },
    async transcribeMedia() {
      return "Transcripción de ejemplo con ingredientes y pasos.";
    },
  };
}
```

La verificación de que compila es `npm run typecheck`, que incluye todos los archivos de `lib/`.

## Ingesta de YouTube

La extracción de un vídeo recorre tres fuentes en orden, y se detiene en la primera que produce una receta válida:

1. **Transcripción** con `yt-dlp`. Primero se descubre qué pistas existen con `--dump-json --skip-download`; después se descargan de una en una, como máximo tres candidatas.
2. **Descripción del vídeo**, que ya viene en los metadatos y muchos creadores usan para listar ingredientes.
3. **Vídeo directo** al proveedor como `fileData.fileUri`, último recurso porque Gemini puede denegarlo con `403 PERMISSION_DENIED`.

Orden de las pistas: las `*-orig` (audio real) primero, luego español, después inglés y el resto. No se usa el campo `language` como primera opción porque YouTube lo detecta mal con frecuencia; por ejemplo, un Short en español puede declararse como `ar`. Si una pista falla con HTTP 429 se prueba la siguiente antes de rendirse.

Cada pista se pide por separado para no disparar el límite de peticiones de YouTube. La transcripción y la descripción no se guardan; solo se persiste la receta resultante y la URL original como origen.

Errores propios y código HTTP:

| Código | Estado | Significado |
| --- | --- | --- |
| `youtube_unavailable` | 422 | No hay transcripción, ni descripción, ni el vídeo directo dio resultado |
| `youtube_rate_limited` | 429 | Todas las pistas fallaron por límite de peticiones de YouTube |
| `transcriber_missing` | 503 | `yt-dlp` no está instalado en la máquina |
| `video_unavailable` | 422 | El vídeo es privado, fue eliminado o no permite acceso |

La interfaz traduce cada código a un mensaje con su acción siguiente. En todos los casos ofrece pegar el texto de la receta.

## Ingesta de TikTok e Instagram

La URL se valida en el cliente y se resuelve en el servidor con `yt-dlp`, que devuelve la URL canónica y la miniatura. El orden de fuentes es:

1. **Subtítulos** de la plataforma, con la misma preferencia por la pista original que en YouTube.
2. **Descripción** del vídeo, que en muchas recetas sociales ya contiene ingredientes y pasos.
3. **Audio o archivo muxado**: se descarga un único archivo con `yt-dlp` y se envía a `transcribeMedia`.

La descarga prefiere audio-only (`m4a`, `mp3`) y, si no existe, un MP4 muxado. No se piden pistas separadas ni se invoca `ffmpeg`, que no está instalado. El archivo se guarda en un temporal y se borra al terminar. Límite: 100 MB; hasta 20 MB se envía inline y por encima se usa la Files API de Gemini.

La transcripción pide texto literal, incluyendo lo que aparece en pantalla, sin resumir ni inventar. Conserva ingredientes, cantidades, temperaturas y tiempos. Tiene un tiempo máximo de 120 s y prueba el siguiente modelo si el primero rechaza el audio. Si no hay voz ni texto, se devuelve `transcription_empty`.

Instagram puede exigir login o cookies. En ese caso `yt-dlp` no puede descargar el contenido y la API responde `social_login_required`; la interfaz ofrece pegar el texto. No se gestionan cuentas ni cookies.

La miniatura de la fuente se guarda en `recipe-covers` al persistir, validando host, `https`, tamaño y tipo. Si falla, la receta se guarda sin portada.

### Modelo, razonamiento y tiempos

- El modelo principal se lee de `GEMINI_MODEL`; el valor por defecto es `gemini-3.5-flash-lite`.
- Si falla, se prueba una cadena de modelos estables y fijados: `gemini-3.5-flash-lite`, `gemini-3.1-flash-lite` y `gemini-3.6-flash`. Los alias `*-latest` apuntan al modelo más nuevo y estuvieron saturados (503).
- La extracción es una tarea estructurada, así que se pide razonamiento bajo: `thinkingLevel: "low"` en Gemini 3 y `thinkingBudget: 0` en Gemini 2.5. Sin esto, el modelo puede tardar más de un minuto con una transcripción larga.
- Cada intento espera como máximo 25 s; el cliente hasta 180 s. Al agotarse el tiempo se pasa al siguiente modelo, y si se acaba la cadena la API responde `timeout` (504).
- Se pasa al siguiente modelo ante 503, 404 o timeout. La cadena se corta ante clave inválida, permisos, cuota agotada o resultado fuera de esquema, porque otro modelo no lo arreglaría.
- Si ningún modelo existe, la API responde `model_unavailable` (503), que es un problema de configuración y no del vídeo.
- Si todos los modelos responden 503 por saturación, la API responde `provider_unavailable` (503) y la interfaz invita a reintentar.
- Los fallos 5xx incluyen `model=` y el motivo del proveedor en el log; nunca la clave.

### Progreso por eventos

`POST /api/ai/extract` responde JSON por defecto. Si la petición envía `Accept: text/event-stream`, responde con eventos:

- `stage` con `{ "id": "captions" | "description" | "transcribing" | "video" | "structuring" | "validating" }`
- `result` con `{ "recipe": ... }`
- `error` con `{ "error": "<código>" }`

Los fallos previos a la extracción (sesión, clave o cuerpo inválido) siguen devolviendo JSON con su estado HTTP. Ni los eventos ni los logs incluyen la clave.

## Garantías sobre la clave

- Se guarda en `localStorage` bajo `konda.ai` (`lib/ai/credentials.ts`).
- Viaja en la cabecera `x-ai-key` en cada petición que la necesita.
- El servidor la usa en memoria y la descarta al terminar la petición.
- No se escribe en Postgres, cookies de servidor, logs ni analítica.
- Los errores se registran solo con código, proveedor y operación (`lib/ai/handler.ts`).
- La interfaz muestra únicamente los últimos cuatro caracteres y nunca precarga la clave completa al reemplazarla.
- El usuario puede eliminarla desde Ajustes; al hacerlo, las funciones de IA quedan bloqueadas.

Riesgo residual: cualquier script que se ejecute en la página puede leer `localStorage`. Por eso no se cargan scripts de terceros y se evita `dangerouslySetInnerHTML`; una CSP estricta es el siguiente paso al desplegar.

## Perfil de maridaje

`inferPairingProfile` recibe título, descripción, ingredientes, pasos, método de cocción, categoría, ingrediente principal y tipo de comida. Devuelve un `DishProfile` con campos de 0 a 5, `sauce`, proteína dominante, momento del menú, temperatura y cocina regional.

La IA no elige la bebida ni inventa bodegas, precios o disponibilidad. La ruta `POST /api/ai/pairings` combina este perfil con el motor determinista de `lib/pairings/engine.ts` y guarda el resultado en `recipe_pairings`. Los acompañamientos y postres no los genera la IA: se puntúan recetas de la biblioteca de la persona y, si ninguna encaja, no se fuerza una sugerencia. El detalle del contrato está en `docs/pairings.md`.
