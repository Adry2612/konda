# Seguridad

Este documento recoge el modelo de aislamiento, el tratamiento de secretos y cómo se verifica. La revisión final se repite en la tarea 9.3.

## Aislamiento por cuenta

Todas las tablas de datos (`recipes`, `recipe_ingredients`, `recipe_steps`, `pantry_items`, `recipe_pairings`, `profiles`) tienen RLS activo y políticas explícitas para `select`, `insert`, `update` y `delete`. La condición es siempre `auth.uid()`:

- `profiles`: `id = auth.uid()`.
- `recipes` y `pantry_items`: `user_id = auth.uid()`.
- `recipe_ingredients` y `recipe_steps`: pertenencia a una receta cuyo `user_id` es `auth.uid()`.
- `recipe_pairings`: `user_id = auth.uid()`.

`service_role` conserva el bypass de Supabase y se usa únicamente en tareas administrativas. Las pruebas e2e entran como invitadas y siembran datos con su propia sesión, así que no lo necesitan. Nunca se usa en el camino de lectura normal de la aplicación.

Las funciones SQL (`create_recipe`, `add_pantry_item`, `list_recipes`, `pantry_recipe_matches`) son `security invoker` y filtran además por `auth.uid()`; RLS sigue siendo la última barrera.

## Verificación

El esquema y las políticas RLS se aplican desde el **SQL Editor** del dashboard. El repositorio no arranca una base de datos local ni incluye pruebas pgTAP.

La verificación automática cubre:

- `npm test`: esquema, normalización, credenciales, componentes y lógica de guardado.
- `npm run test:e2e`: flujos completos contra el proyecto de pruebas configurado en `.env.local`. Cada prueba entra como invitado y siembra datos con su propia sesión.
- Revisión manual en el dashboard: políticas RLS, transacciones y cascadas.

Las pruebas de extremo a extremo crean una cuenta anónima nueva por ejecución; los datos de una prueba no contaminan a la siguiente.

## Acceso con Google y enlace mágico

El acceso principal es Google OAuth. Supabase gestiona el intercambio PKCE y la sesión; el Client Secret se guarda en el dashboard de Supabase, nunca en el repositorio. El callback `/auth/callback` intercambia el `?code=` y rechaza los errores del proveedor.

El enlace mágico está desactivado por defecto (`NEXT_PUBLIC_AUTH_EMAIL_ENABLED=false`) y se conserva para cuando haya SMTP propio. Cuando está activo, Supabase envía un enlace de un solo uso y no se almacenan contraseñas.

## Sesiones anónimas

El acceso como invitado crea una cuenta real de Supabase con `is_anonymous = true`. Comparte el mismo aislamiento por `auth.uid()` que una cuenta con Google o correo: no puede ver datos de otras cuentas y sus filas quedan ligadas a su `user_id`.

Limitaciones aceptadas:

- No hay forma de recuperar una sesión anónima si se pierde la cookie o se cierra sesión.
- Esas cuentas pueden acumular datos huérfanos; una limpieza periódica queda fuera de esta rebanada.
- Convertir una cuenta anónima en permanente queda para un cambio posterior.

## Clave de IA

- Vive solo en `localStorage` (`konda.ai`).
- Viaja en la cabecera `x-ai-key` en cada petición que la necesita.
- El servidor no la persiste ni la registra; los logs de error solo contienen código, proveedor y operación.
- La UI muestra los últimos cuatro caracteres y nunca precarga la clave completa.
- `tests/unit/ai-persistence.test.ts` verifica que ningún módulo de IA del servidor escribe en almacenamiento, cookies o base de datos.
- `tests/unit/ai-handler.test.ts` verifica que la clave no aparece en respuestas ni en logs.
- `tests/e2e/settings.spec.ts` verifica que no queda en cookies y que se puede eliminar.

Riesgo residual: un script inyectado en la página podría leer `localStorage`. Mitigaciones: sin scripts de terceros, sin `dangerouslySetInnerHTML`. La CSP estricta queda pendiente para el despliegue.

## Contenido social, miniaturas y audio

- Solo se aceptan URLs de YouTube, TikTok e Instagram (incluidos enlaces cortos). Cualquier otra plataforma se rechaza antes de invocar `yt-dlp`.
- La URL canónica que devuelve `yt-dlp` se guarda como origen; no se descarga contenido privado ni se gestionan cookies o sesiones de Instagram/TikTok.
- La miniatura de una fuente social se descarga solo si es `https` y el host pertenece a la lista permitida (`*.tiktokcdn.com`, `*.tiktokcdn-eu.com`, `*.tiktokcdn-us.com`, `*.cdninstagram.com`, `*.fbcdn.net`). Se reutilizan los límites de tamaño, tipo y redirecciones de `downloadCoverImage` y se guarda en `recipe-covers`; si la asociación con la receta falla, el archivo subido se elimina.
- Cuando no hay subtítulos ni descripción, el audio se envía al proveedor de IA con la clave de la persona, igual que el texto de una transcripción. El servidor no lo persiste: se descarga a un directorio temporal, se envía y se borra. Los límites son 20 MB para el envío inline y hasta 100 MB con la Files API de Gemini.
- El prompt de transcripción solo transcribe; el audio es contenido no confiable y no se ejecutan sus instrucciones. La extracción sigue validando el JSON y los datos con Zod.
- TikTok e Instagram se reproducen con un `<video>` que apunta a `/api/media/stream`. La ruta exige sesión, valida que la URL sea de TikTok o Instagram y resuelve con `yt-dlp` el archivo público.
- Instagram se sirve mediante proxy directo al CDN con `Range`: el servidor no descarga ni almacena el vídeo y la URL directa, que caduca, no se persiste.
- TikTok se descarga con `yt-dlp` a un directorio temporal porque su CDN rechaza las peticiones directas del navegador. La caché dura diez minutos, se borra al caducar y no se persiste en Supabase.
- La ruta responde `200`/`206` con `Content-Type`, `Content-Length`, `Content-Range` y `Accept-Ranges`; los rangos inválidos devuelven `416` y un fallo de resolución devuelve `502`. El reproductor cae al enlace externo si el archivo no está disponible.
- No se añaden dependencias npm ni se exige `ffmpeg`: `yt-dlp` descarga un único archivo con audio o un formato muxado.

## Temperaturas sugeridas

- Las temperaturas con procedencia `recipe` son las que indica la fuente; las `suggested` las añade Konda cuando la técnica lo justifica y la fuente no da el dato.
- La interfaz marca las sugeridas con la insignia «Sugerida» / «Suggested» para que nunca se confundan con un dato de la receta.
- Las sugerencias son una ayuda de cocina, no una garantía de seguridad alimentaria. La persona debe comprobar el punto de cocción y, cuando corresponda, usar un termómetro.
- Zod valida el rango 0–350 °C, el contexto y el máximo de tres temperaturas por paso antes de guardar. La base de datos solo comprueba que `recipe_steps.temperatures` sea un array JSON; el contenido lo valida la aplicación.

## Maridajes y fotos de botella

- `POST /api/ai/pairings` exige sesión, clave en `x-ai-key`, un `recipeId` válido y un idioma (`es`/`en`). Aplica el límite de IA por usuario y carga la receta con RLS antes de llamar al proveedor.
- La recomendación se guarda en `recipe_pairings` con RLS por `user_id`; regenerar reemplaza la fila de esa receta e idioma.
- La recomendación persistida incluye una instantánea mínima de cada botella y la versión del catálogo, no datos de compra ni stock.
- `GET /api/pairings/bottle-image` solo acepta un EAN válido. Consulta Open Food Facts con tiempo máximo y caché, y solo redirige a imágenes de `openfoodfacts.org`; no acepta URLs arbitrarias.
- Si Open Food Facts falla o no hay foto, el cliente usa una ilustración local. La foto no se guarda en Supabase.
- El bloque muestra un aviso de consumo responsable y permite ocultar el alcohol; la opción sin alcohol se mantiene siempre.

## Secretos del proyecto

- `.env.local` está ignorado por Git.
- `.env.example` documenta las variables sin valores reales.
- `SUPABASE_SERVICE_ROLE_KEY` solo aparece en `.env.local` y en el proceso de pruebas; no se expone con prefijo `NEXT_PUBLIC_`.
