# Konda

Sistema operativo culinario personal. Convierte un vídeo o un texto disperso en una receta estructurada, la guarda en tu biblioteca y te dice qué puedes cocinar con lo que hay en tu despensa.

El proyecto se construye por cambios de OpenSpec.

## Qué incluye esta rebanada

- Acceso con Google o como invitado sin correo (sesión anónima de Supabase); el enlace mágico queda disponible tras un flag y un SMTP propio.
- Captura desde una URL de YouTube (vídeo o su transcripción automática) o desde texto pegado, con vista previa antes de guardar.
- Extracción estructurada con Gemini usando la clave del propio usuario.
- Inicio con plan semanal de comidas, recetas del día y últimas recetas añadidas.
- Recetario con búsqueda sin acentos y filtros por categoría, comida, estilo y tiempo; detalle y borrado.
- Despensa con alta, edición, cantidades y ranking de recetas listas o casi listas.
- Sustituciones sugeridas por IA, siempre presentadas como propuesta.
- Service Mode a pantalla completa con pasos, temporizador y mise en place.
- Interfaz ES/EN, tema oscuro editorial y verificación automática de contraste.

Queda fuera de esta rebanada: el recomendador emocional completo, la edición avanzada de recetas y las recetas compartidas.

## Rutas

| Ruta | Descripción |
| --- | --- |
| `/login` | Acceso por enlace mágico o como invitado. |
| `/` | Inicio: plan semanal, recetas de hoy o últimas añadidas y captura. |
| `/recetario` | Listado completo agrupado por tipo de plato, con filtros. |
| `/recipes/new` | Captura por URL o texto y revisión del borrador. |
| `/recipes/[id]` | Detalle de la receta. |
| `/recipes/[id]/cook` | Service Mode a pantalla completa. |
| `/pantry` | Despensa y recomendaciones. |
| `/settings` | Clave de IA y preferencias de la cuenta. |
| `/api/ai/*` | Server routes de validación, extracción y sustituciones. |

## Stack

- Next.js 16 (App Router) con React 19 y TypeScript.
- Tailwind CSS 4 con tokens propios de tema oscuro editorial.
- Supabase (Postgres + Auth) con RLS; el acceso se hace con la sesión de cada persona.
- `@google/genai` detrás de un adaptador de proveedores; la clave de IA es del usuario y vive solo en su navegador.
- Vitest, Testing Library y Playwright.

## Requisitos

- Node.js 22 o superior y npm 10 o superior.
- Un proyecto alojado de Supabase. El esquema se aplica desde el **SQL Editor** del dashboard.
- `yt-dlp` para procesar URLs de YouTube. En macOS:

```bash
brew install yt-dlp
```

El paquete de Homebrew incluye `deno`, que yt-dlp usa para resolver los retos de YouTube. La captura por texto no necesita esta herramienta.

- Navegador de Playwright para las pruebas de extremo a extremo:

```bash
npx playwright install chromium
```

## Puesta en marcha

```bash
npm install
cp .env.example .env.local
# rellena la URL y la clave anónima de tu proyecto alojado
npm run dev
```

Antes de arrancar, aplica `supabase/hosted-setup.sql` en el **SQL Editor** del proyecto alojado (una sola vez en un proyecto nuevo) y configura las URLs de autenticación como se explica en la sección de Supabase.

La aplicación queda en `http://localhost:3000`.

## Variables de entorno

| Variable | Uso |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | URL del proyecto alojado de Supabase. |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Clave anónima; se usa en el navegador y en el servidor con la sesión de la persona. |
| `SUPABASE_SERVICE_ROLE_KEY` | Solo pruebas de extremo a extremo y tareas administrativas. Nunca se expone al cliente. |
| `GEMINI_MODEL` | Modelo principal del proveedor de IA. Por defecto `gemini-3.5-flash-lite`; si falla, Konda prueba `gemini-3.1-flash-lite` y `gemini-3.6-flash`. |

`.env.local` está ignorado por Git. `.env.example` sí se versiona y no contiene secretos.

## Comandos

| Comando | Qué hace |
| --- | --- |
| `npm run dev` | Servidor de desarrollo con Turbopack. |
| `npm run build` | Compilación de producción. |
| `npm run start` | Sirve la compilación de producción. |
| `npm run lint` | ESLint sobre todo el repositorio. |
| `npm run typecheck` | Comprobación de tipos sin emitir archivos. |
| `npm test` | Suite de Vitest una vez. |
| `npm run test:watch` | Vitest en modo vigilancia. |
| `npm run test:e2e` | Compila, sirve en el puerto 3100 y ejecuta Playwright contra el proyecto configurado en `.env.local`. |

## Pruebas

| Capa | Qué cubre | Comando |
| --- | --- | --- |
| Unidad y componentes | Esquema de receta, normalización, temporizadores, credenciales, filtros, contraste, i18n y componentes | `npm test` |
| Extremo a extremo | Acceso, biblioteca, captura, despensa, Service Mode, inglés y accesibilidad con axe | `npm run test:e2e` |

`npm run test:e2e` necesita el puerto 3100 libre y un proyecto de Supabase de pruebas configurado en `.env.local`. Playwright entra como invitado, compila la aplicación, la sirve en modo producción y siembra datos con la propia sesión. No usa correo, servicios locales ni la clave de servicio.

Los detalles de accesibilidad y rendimiento están en `docs/accessibility.md` y `docs/performance.md`.

## Supabase

El esquema y las migraciones viven en `supabase/migrations/`. El archivo `supabase/hosted-setup.sql` contiene el esquema completo listo para pegar en el dashboard.

### Proyecto alojado

1. Crea un proyecto en [supabase.com](https://supabase.com/dashboard).
2. Copia en `.env.local` la URL y la clave anónima de *Project Settings → API*:

```bash
NEXT_PUBLIC_SUPABASE_URL=https://<project-ref>.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=<anon-key>
```

3. Abre el **SQL Editor** del dashboard, pega `supabase/hosted-setup.sql` entero y ejecútalo una sola vez en un proyecto nuevo. Para cambios posteriores, aplica el archivo de `supabase/migrations/` que corresponda.
4. En *Authentication → URL Configuration*:
   - *Site URL*: la URL canónica de producción (por ejemplo, `https://konda.example`). Si todavía no tienes dominio, usa `http://localhost:3000` solo mientras desarrollas.
   - *Redirect URLs*: añade `http://localhost:3000/**`, `http://localhost:3001/**` y el dominio real o las URLs de preview.
   La aplicación envía el origen actual en el destino de retorno; Supabase solo lo respeta si ese origen está en *Redirect URLs*. Si falta, usa *Site URL* como respaldo: por eso el acceso vuelve siempre a localhost cuando esa es la Site URL.
5. En *Authentication → Providers → Google*, activa el proveedor y pega el Client ID y Client Secret. Si quieres el botón «Probar sin cuenta», activa también *Allow anonymous sign-ins*.
6. Reinicia `npm run dev`.

Notas:

- El acceso principal es Google. El enlace mágico queda desactivado por defecto; para reactivarlo configura SMTP y `NEXT_PUBLIC_AUTH_EMAIL_ENABLED=true`. La guía completa está en [`docs/auth-google.md`](docs/auth-google.md).
- Supabase limita el correo integrado (pocos envíos por hora y solo a miembros del equipo del proyecto). Editar la plantilla no requiere SMTP; para enviar a cualquier persona configura un SMTP propio en *Authentication → SMTP Settings*.
- La plantilla del correo de acceso está versionada en `supabase/email-templates/magic-link.html`; los pasos para aplicarla y el requisito de *Site URL* están en [`docs/email-templates.md`](docs/email-templates.md).
- El plan semanal, su tabla y el orden de despliegue están en [`docs/meal-planner.md`](docs/meal-planner.md).
- Para las pruebas e2e usa un proyecto de pruebas aparte: las pruebas crean cuentas anónimas y datos reales.
- El esquema y las políticas RLS se revisan y aplican desde el dashboard; el repositorio no arranca una base de datos local.

## Estructura

```
app/
  (auth)/login/          # acceso por enlace mágico o invitado
  (app)/                 # shell con navegación: biblioteca, recetas, despensa, ajustes
  (cook)/                # Service Mode sin la navegación habitual
  api/ai/                # server routes de IA
components/
  app-shell/             # navegación, idioma, hidratación
  library/               # tarjetas y filtros
  ui/                    # primitivas visuales
lib/
  ai/                    # contrato de proveedor, Gemini, handler, credenciales
  cooking/               # modelo y persistencia de la sesión
  ingredients/           # normalización compartida
  pantry/, recipes/      # consultas y filtros
  schemas/               # Zod
messages/                # textos ES/EN
supabase/migrations/     # esquema versionado
supabase/hosted-setup.sql # esquema completo para el SQL Editor
tests/unit/              # Vitest
tests/e2e/               # Playwright
docs/                    # accesibilidad, seguridad, rendimiento, proveedor de IA
openspec/                # especificaciones y cambios
```

## Acceso como invitado

"Probar sin cuenta" crea una cuenta anónima de Supabase (`is_anonymous`), con su propio `user_id` y RLS como cualquier otra. No envía correos ni pide contraseña. La sesión queda ligada a la cookie de este navegador: si se cierra sesión o se borran las cookies, esos datos no se pueden recuperar. Para conservarlos, usa el acceso por correo.

## Diseño

Tema oscuro editorial: carbón `#121212`, superficies `#1E1E20` y `#26262A`, tinta `#F4F4F5`, acento carmesí `#E63946` reservado para fondos, bordes y estados, y `#F58A93` para texto de acento (contraste AA). Tipografía Geist Sans, Geist Mono y Newsreader. Iconografía Phosphor. Bordes de 1 px, radios de 6 a 12 px, sin sombras difusas ni degradados.

Los tokens están en `app/globals.css` y una prueba automática verifica el contraste WCAG AA de cada par texto/superficie.

## Problemas habituales

- **El puerto 3000 está ocupado**: `npm run dev -- --port 3001` y añade `http://localhost:3001/**` a las *Redirect URLs* del dashboard.
- **No llega el correo**: solo aplica si activaste `NEXT_PUBLIC_AUTH_EMAIL_ENABLED`. Revisa *Authentication → SMTP Settings* y la cuota de correo del proyecto alojado. Si no quieres usar correo, entra con Google o pulsa «Probar sin cuenta».
- **El acceso vuelve a otro origen**: revisa *Site URL* y *Redirect URLs* en *Authentication → URL Configuration* del dashboard.
- **Google devuelve `redirect_uri_mismatch`**: la URI autorizada en Google debe ser `https://<project-ref>.supabase.co/auth/v1/callback`; revisa [`docs/auth-google.md`](docs/auth-google.md).
- **Google devuelve `access_denied`**: publica la pantalla de consentimiento o añade tu cuenta a los usuarios de prueba.
- **Playwright no arranca**: el puerto 3100 está ocupado; libéralo antes de `npm run test:e2e`.
- **Las pruebas e2e no encuentran la sesión**: comprueba que `NEXT_PUBLIC_SUPABASE_URL` y `NEXT_PUBLIC_SUPABASE_ANON_KEY` apuntan al proyecto de pruebas y que el acceso anónimo está activado.
- **YouTube no se puede procesar**: comprueba `yt-dlp --version`. Konda prueba primero la transcripción, después la descripción del vídeo y por último el vídeo directo; si todo falla, ofrece pegar el texto. El motivo exacto aparece en el log del servidor (`reason=...`).
- **`youtube_rate_limited` (429)**: YouTube está limitando las descargas de pistas desde tu conexión. La app reintenta con otra pista automáticamente; si se agotan, espera unos minutos y vuelve a intentarlo, o pega el texto.
- **`transcriber_missing` (503)**: `yt-dlp` no está instalado o no está en el `PATH`. Instálalo con `brew install yt-dlp`, comprueba `yt-dlp --version` y reinicia `npm run dev`.
- **`video_unavailable` (422)**: el vídeo es privado, ha sido eliminado o no admite acceso. Prueba con otro vídeo o pega el texto.
- **`model_unavailable` (503)**: ningún modelo de la cadena existe para tu clave. Revisa el resultado de `GET /v1beta/models` y ajusta `GEMINI_MODEL`; los alias `*-latest` no son estables.
- **`provider_unavailable` (503)**: el modelo está saturado. Konda prueba la cadena de modelos estables, uno por uno, con 25 s por intento. Si todos están ocupados, espera un minuto y vuelve a intentarlo. El log muestra `model=` y el motivo.
- **La extracción tarda más de la cuenta**: Konda pide razonamiento bajo y espera 25 s por modelo antes de pasar al siguiente. Si tu modelo no admite ese nivel, reintenta sin él.
- **El progreso se queda en «Extrayendo la receta»**: el navegador o un proxy no están entregando el flujo de eventos. La app sigue esperando el resultado y lo muestra al terminar; si se repite, comprueba que no haya un proxy buffering delante de `/api/ai/extract`.

## OpenSpec

```bash
openspec list                 # cambios activos
openspec status --change <cambio>
openspec validate <cambio>
```

El flujo de trabajo del repositorio usa los comandos `/opsx-*` de OpenCode.
