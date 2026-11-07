# Design

## Context

Ver `proposal.md` para la motivación. El repositorio está vacío salvo por la configuración de OpenSpec: no hay código, ni historial Git, ni credenciales de servicios. Todo el stack se elige aquí.

Restricciones que condicionan el diseño:

- La API key de IA es del usuario y solo puede vivir en su navegador; el servidor la recibe y la descarta (spec `ai-credentials`).
- El producto es privado por cuenta: cada receta y cada ingrediente pertenece a una persona (`user-accounts`, `recipe-library`, `pantry`).
- La estética requerida es dark industrial con precisión editorial, no un panel SaaS genérico (`interface-foundation`).
- La rebanada es vertical: se prefiere una función completa y demostrable antes que tres fases a medias.

## Goals / Non-Goals

**Goals:**

- Un único despliegue Next.js que sirva UI, server routes de IA y acceso a Supabase, sin servicio backend adicional.
- Contrato de proveedor de IA que permita añadir OpenAI o Anthropic más adelante sin tocar la UI.
- Esquema Postgres con RLS activo desde la primera migración, no como endurecimiento posterior.
- Service Mode fiable con temporizadores basados en marcas de tiempo, no en intervalos acumulativos.
- Tokens de diseño y traducciones como fuente única, sin valores visuales dispersos.

**Non-Goals:**

- Ingesta directa de TikTok, Instagram o cualquier plataforma que requiera descarga de vídeo; queda como cambio futuro con su propia decisión de infraestructura.
- Recomendador emocional completo y filtro temporal automático; la despensa de esta rebanada solo cruza ingredientes.
- Edición manual avanzada de recetas, recetas compartidas, planes semanales, listas de compra.
- Aplicación móvil nativa, PWA offline completo, notificaciones push.
- Despliegue a producción con dominio propio y correo transaccional dedicado.

## Decisions

### 1. Next.js App Router con Server Components por defecto

Se usa App Router con React Server Components para las vistas de datos (biblioteca, detalle, despensa) y Client Components solo donde hay interacción intensa: captura, Service Mode, ajustes de clave y conmutador de idioma. Las mutaciones van por Server Actions cuando son formularios propios y por server routes cuando el cliente necesita control fino del estado (extracción con streaming de progreso y validación de clave).

**Alternativas consideradas:** SPA con Vite + API separada (más piezas y otro despliegue); Pages Router (peor encaje con Server Actions y streaming). Se descartan por coste operativo.

### 2. Supabase para identidad y datos, con RLS desde el inicio

`@supabase/ssr` gestiona la sesión con cookies HttpOnly y un middleware refresca el token en cada navegación. El acceso a datos se hace con el cliente autenticado del usuario, nunca con `service_role` en el camino de lectura normal, de modo que RLS sea la última línea de defensa y no un adorno. Todas las tablas llevan `user_id uuid not null references auth.users(id) on delete cascade` y políticas `using (auth.uid() = user_id)` para `select/insert/update/delete`.

**Alternativas consideradas:** Prisma + Postgres propio (más control, pero hay que construir auth y RLS a mano); SQLite local (no cumple el requisito de acceso multi-dispositivo). Se descartan por alcance.

### 3. Modelo de datos normalizado para ingredientes y pasos

- `profiles`: `id` (= `auth.users.id`), `display_name`, `locale`, `created_at`.
- `recipes`: `id`, `user_id`, `title`, `description`, `prep_minutes`, `cook_minutes`, `difficulty` (enum), `meal_type` (enum), `dish_type` (enum), `macros` (jsonb con `kcal`/`protein`/`carbs`/`fat` y bandera `estimated`), `source_url`, `source_kind` (`youtube` | `text`), `created_at`, `updated_at`.
- `recipe_ingredients`: `id`, `recipe_id`, `position`, `name`, `normalized_name`, `quantity` (numeric nullable), `unit` (text nullable), `note`.
- `recipe_steps`: `id`, `recipe_id`, `position`, `instruction`, `duration_seconds` (nullable).
- `pantry_items`: `id`, `user_id`, `name`, `normalized_name`, `quantity`, `unit`, `created_at`, con `unique (user_id, normalized_name)`.
- `tags` como `text[]` en `recipes` para filtros rápidos, con índice GIN.

Los ingredientes se normalizan en escritura (`lower`, sin acentos, singular aproximado ES/EN) y se guardan en `normalized_name`; así la comparación con la despensa es determinista y no depende de la IA en tiempo de consulta. La búsqueda usa `pg_trgm` sobre `recipes.title` y `recipe_ingredients.normalized_name`.

**Alternativas consideradas:** guardar la receta como un único `jsonb` (más simple de escribir, pero imposible de filtrar y agregar con SQL); tabla de etiquetas con join (correcta a largo plazo, sobredimensionada para esta rebanada).

### 4. Adaptador de proveedor con Gemini como única implementación

Contrato `AiProvider` con tres operaciones: `validateKey`, `extractRecipe(input)` y `suggestSubstitutions(input)`. Cada operación recibe la clave por parámetro y devuelve datos ya validados con Zod. El registro de proveedores es un mapa `providerId → factory`; pedir un id ausente devuelve `400 unsupported_provider` sin tocar la red.

Gemini se implementa con `@google/genai`, `responseMimeType: application/json` y `responseSchema` derivado del esquema Zod, de modo que el proveedor no pueda devolver prosa. El modelo se lee de `GEMINI_MODEL` con un valor por defecto, para poder cambiar de modelo sin desplegar código.

**Alternativas consideradas:** llamar a `@google/genai` desde el navegador (menos código, pero expone la clave en el bundle de ejecución y complica el manejo de errores y límites); usar un SDK multi-proveedor tipo Vercel AI SDK (atractivo, pero añade una capa que aún no se necesita con un solo proveedor).

### 5. La clave viaja por cabecera y nunca se registra

El navegador guarda la clave en `localStorage` bajo `konda.ai` y la envía en `x-ai-key`, junto a `x-ai-provider`. Los server routes:

1. Verifican sesión de Supabase; sin sesión responden `401` sin contactar al proveedor.
2. Leen las cabeceras, aplican un límite de peticiones por usuario en memoria (ventana deslizante) y construyen el proveedor.
3. No incluyen la clave en logs, mensajes de error ni respuestas; los errores se traducen a códigos (`invalid_key`, `quota_exceeded`, `provider_unavailable`, `timeout`, `invalid_result`).
4. Devuelven `Cache-Control: no-store`.

La validación de la clave se hace con una llamada mínima (`validateKey`) que no genera contenido costoso.

**Alternativas consideradas:** guardar la clave cifrada en Supabase (mejor UX multi-dispositivo, pero contradice la promesa de privacidad del documento y crea una superficie de custodia); pasarla por cookie (se enviaría en cada request y quedaría sujeta a CSRF).

### 6. Ingesta de YouTube mediante el proveedor; texto como camino universal

Para URLs de YouTube/Shorts se intenta primero enviar la URL al proveedor como `fileData`. La API de Gemini devuelve `403 PERMISSION_DENIED` en muchos proyectos para URLs externas, así que, ante un 403 o un 400, el handler obtiene la transcripción con `yt-dlp` y la procesa como texto. La transcripción se elige por idioma (original del vídeo, luego español e inglés; manual antes que automática), se limpia de tiempos y repeticiones y se limita a 30 000 caracteres. El origen de la receta se mantiene como la URL del vídeo.

El prompt exige marcar como `null` lo que no aparezca en la fuente y prohíbe inventar cantidades; los ingredientes sin cantidad se representan con `quantity: null` y `note: "al gusto"`. Si no hay subtítulos utilizables, la interfaz ofrece pegar el texto. TikTok e Instagram se rechazan en el cliente antes de llamar al servidor.

**Alternativas consideradas:** descargar el vídeo y subirlo a la Files API (requiere ffmpeg, más peso y sigue sujeto al bloqueo de permisos); API de transcripción de terceros (coste extra y otra clave); pedir siempre la transcripción a mano (peor experiencia). Se elige `yt-dlp` porque resuelve la firma de YouTube, funciona en local y no exige subir el vídeo entero.

### 7. Validación compartida con Zod

Un paquete interno `lib/schemas/recipe.ts` define `RecipeDraftSchema` y sus subesquemas. El mismo esquema valida la respuesta del proveedor en el servidor, el borrador en el cliente y el payload antes de insertar. Los errores de validación se convierten en una lista de campos con mensaje traducible, nunca en el error crudo de Zod.

**Alternativas consideradas:** validar solo en el cliente (permite datos corruptos por llamadas directas); confiar en el JSON del modelo (los LLM incumplen formatos de forma intermitente).

### 8. i18n sin prefijo de ruta

`next-intl` en modo "sin enrutado i18n": el locale vive en la cookie `konda.locale` y en `profiles.locale`, con español por defecto y respaldo a español si falta una clave. Los mensajes están en `messages/es.json` y `messages/en.json`. No se usa segmento `[locale]` porque la app es privada, no necesita SEO por idioma y evita duplicar todas las rutas y redirecciones.

**Alternativas consideradas:** rutas `/[locale]/...` (mejor para SEO público, irrelevante aquí); diccionario propio con `useContext` (menos dependencias, pero sin formato de fechas ni plurales).

### 9. Sistema de diseño con tokens CSS y Tailwind

Tailwind v4 con `@theme` define los tokens: `--color-canvas #121212`, `--color-surface #1E1E20`, `--color-surface-raised #26262A`, `--color-ink #F4F4F5`, `--color-ink-muted #A1A1AA`, `--color-line rgba(244,244,245,0.10)`, `--color-accent #E63946`, más las variantes apagadas de acento para estados. Radios de 8–12 px, bordes de 1 px, sin sombras difusas ni degradados.

Tipografía: Geist Sans (cuerpo y controles), Geist Mono (tiempos, cantidades, metadatos) y Newsreader (títulos editoriales), servidas con `next/font` para evitar peticiones a terceros. Iconos: `@phosphor-icons/react` con `weight="bold"` y `weight="fill"` para estados activos.

Las animaciones de entrada usan un componente `Reveal` con Framer Motion (`opacity` + `translateY(12px)`, 600 ms, `cubic-bezier(0.16, 1, 0.3, 1)`, escalonado por índice) y `useReducedMotion` para desactivarlas. Los micro-estados usan CSS.

**Alternativas consideradas:** CSS Modules (control total, más código repetido); shadcn/ui (trae estética y dependencias que chocan con el protocolo visual y con la prohibición de Lucide).

### 10. Estado del Service Mode en contexto + `localStorage`

La sesión de cocina se modela como `{ recipeId, stepIndex, startedAt, timers: Record<stepId, { endsAt?: number; remaining: number; running: boolean }>, checkedIngredients: string[], updatedAt }`. Se guarda con debounce en `localStorage` bajo `konda.cooking.<recipeId>`. Los temporizadores calculan el restante desde `endsAt` en cada tick y al recuperar el foco, de modo que el cambio de pestaña no los desfasa. No se añade una librería de estado global.

**Alternativas consideradas:** Zustand con `persist` (cómodo, una dependencia más para un único árbol de estado); estado solo en memoria (pierde la sesión al recargar, incumple `cooking-session`).

### 11. Matching de despensa determinista en el servidor

El ranking se calcula con una consulta que compara `recipe_ingredients.normalized_name` contra `pantry_items.normalized_name` del usuario, devuelve por receta el número de faltantes y el detalle de cuáles son. La cobertura y el tiempo total ordenan el resultado. Las sustituciones son una capa opcional encima: si el proveedor falla, el ranking se mantiene y solo se degrada esa sección.

**Alternativas consideradas:** delegar todo el ranking al LLM (caro, no determinista y lento para listados); calcular en el cliente descargando todas las recetas (aceptable a corto plazo, pero duplica lógica y crece mal).

### 12. Estructura del repositorio

```
app/
  (auth)/login/page.tsx
  (app)/layout.tsx            # shell autenticado, navegación, locale
  (app)/page.tsx              # biblioteca / Menu Board
  (app)/recipes/[id]/page.tsx
  (app)/recipes/[id]/cook/page.tsx
  (app)/pantry/page.tsx
  (app)/settings/page.tsx
  api/ai/validate/route.ts
  api/ai/extract/route.ts
  api/ai/substitutions/route.ts
components/                   # primitivas, tarjetas, reveal, brand seal
lib/supabase/{client,server,middleware}.ts
lib/ai/{provider,registry,gemini}.ts
lib/schemas/recipe.ts
lib/i18n/*.ts
messages/{es,en}.json
supabase/migrations/*.sql
tests/{unit,e2e}/
```

### 13. Pruebas proporcionales al riesgo

Vitest para esquemas Zod, normalización de ingredientes, cálculo de faltantes y lógica de temporizadores. Playwright para tres flujos: acceso por enlace mágico (con Supabase local), extracción con proveedor simulado y sesión de cocina con recarga. Las políticas RLS se prueban con SQL directo usando dos usuarios sembrados: el usuario A no puede leer ni escribir filas del usuario B.

**Alternativas consideradas:** solo pruebas end-to-end (lentas y frágiles para lógica pura); sin pruebas de RLS (el fallo más caro posible en este producto).

### 14. Sesión anónima de Supabase para invitados

La pantalla de acceso ofrece "Probar sin cuenta", que llama a `supabase.auth.signInAnonymously()`. La sesión anónima es una cuenta real de `auth.users` (`is_anonymous = true`), por lo que RLS, el trigger de perfil y todo el modelo de datos funcionan sin cambios. El aviso de la pantalla deja claro que los datos quedan ligados al navegador y se pierden al cerrar sesión, porque no hay correo con el que recuperarlos.

**Alternativas consideradas:** un modo sin autenticación con datos en `localStorage` (duplicaría la capa de datos y rompería RLS); una clave de servicio desde el cliente (inaceptable); un usuario de desarrollo fijo con auto-login (imposible de aislar y peligroso fuera de local).

## Risks / Trade-offs

- **El modelo de Gemini puede no aceptar vídeo por URL o cambiar de comportamiento** → el modelo es configurable por entorno y la captura por texto es siempre el camino de respaldo; el prompt prohíbe inventar datos.
- **La ingesta de YouTube por `fileUri` puede devolver 403 PERMISSION_DENIED** → se obtiene la transcripción con `yt-dlp` y se procesa como texto; si no hay subtítulos, se pide el texto.
- **`yt-dlp` es una dependencia del sistema y YouTube cambia con frecuencia** → la captura por texto no depende de ella; los fallos se registran con un código propio (`youtube_unavailable`) y un mensaje accionable.
- **`localStorage` es accesible desde JavaScript de la página** → CSP estricta, sin scripts de terceros, sin `dangerouslySetInnerHTML`; se documenta el riesgo residual y se ofrece borrar la clave. No se puede eliminar del todo con la restricción BYO actual.
- **Los enlaces mágicos dependen del correo de Supabase y de sus límites de envío** → en desarrollo se usa el buzón local de Supabase; para producción se configura SMTP propio (fuera de este cambio).
- **Una política RLS mal escrita filtra datos entre cuentas** → migraciones versionadas con políticas explícitas por operación y prueba automatizada con dos usuarios.
- **El límite de peticiones en memoria no sobrevive a varias instancias serverless** → se acepta como mitigación best-effort en la rebanada; si hay abuso real se sustituye por un límite en Supabase o en el borde de la plataforma.
- **La extracción consume cuota del usuario y puede tardar** → validación previa de la clave, timeout explícito, botón de reintento y ningún guardado parcial.
- **Una sesión anónima no se puede recuperar si se pierde la cookie** → se advierte antes de entrar y se documenta; convertirla en cuenta permanente queda fuera de esta rebanada.
- **Dos idiomas doblan la superficie de textos** → claves tipadas, respaldo a español y una tarea de revisión de paridad ES/EN en las tareas.
- **Tailwind v4 y `next-intl` evolucionan rápido** → versiones fijadas en `package.json` y actualización deliberada, no automática.

## Migration Plan

1. Andamiaje del proyecto y tokens de diseño; la app arranca sin datos.
2. Migraciones SQL en Supabase (local primero) y verificación de RLS con dos usuarios.
3. Autenticación y shell protegido; sin sesión no hay acceso a rutas privadas.
4. Adaptador de IA, server routes y ajustes de clave.
5. Ingesta, biblioteca, despensa y Service Mode.
6. Pruebas y despliegue de vista previa.

Al ser un producto nuevo sin usuarios ni datos, la reversión consiste en volver a la rama anterior y eliminar el proyecto de Supabase de desarrollo; no se requiere migración de datos ni periodo de compatibilidad.

## Open Questions

- Región del proyecto Supabase y proveedor de correo transaccional para producción: se deciden al desplegar, no cambian el esquema ni las tareas.
- Plataforma de despliegue definitiva (Vercel u otra con soporte de Next.js): la estructura no depende de ella.
- Si el vídeo por URL falla de forma sistemática con el modelo elegido, se evaluará una API de transcripción como cambio posterior con su propio coste y clave.
