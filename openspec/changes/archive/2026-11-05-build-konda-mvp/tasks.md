# Tasks

## 1. Andamiaje y sistema de diseño

- [x] 1.1 Inicializar el proyecto con Next.js (App Router), TypeScript, Tailwind CSS, ESLint y Vitest; verificar que `npm run build` y `npm run test` terminan sin errores.
- [x] 1.2 Definir los tokens del tema dark editorial en `@theme` (canvas, superficies, tinta, línea, acento y pasteles apagados) y cargar Geist Sans, Geist Mono y Newsreader con `next/font`; verificar que la página de muestra usa únicamente esos tokens y que no queda ninguna referencia a Inter, Roboto u Open Sans.
- [x] 1.3 Implementar las primitivas visuales compartidas (botón, tarjeta con borde de 1px, badge de estado, `kbd`, sello del kanji 献) sin sombras difusas ni degradados; verificar con pruebas de componente en `tests/unit/components`.
- [x] 1.4 Crear el componente `Reveal` con Framer Motion (opacidad y desplazamiento de 12px, 600 ms) y desactivación con `prefers-reduced-motion`; verificar con una prueba que simula movimiento reducido y comprueba que no se aplica animación.
- [x] 1.5 Añadir una prueba automática de contraste WCAG AA para los pares texto/superficie del tema; verificar que falla si se cambia un token por debajo de 4.5:1.
- [x] 1.6 Fijar las versiones de dependencias y documentar en `README.md` los requisitos (Node, Supabase CLI), la instalación y los comandos; verificar siguiendo el README en una copia limpia.

## 2. Supabase: esquema, RLS y autenticación

- [x] 2.1 Inicializar Supabase local con `supabase init` y añadir la migración con `profiles`, `recipes`, `recipe_ingredients`, `recipe_steps`, `pantry_items`, enums y extensión `pg_trgm`; verificar con `supabase db reset` sin errores.
- [x] 2.2 Crear las políticas RLS de `select`, `insert`, `update` y `delete` por tabla usando `auth.uid() = user_id`, más el trigger que crea el perfil al registrarse; verificar que `supabase db lint` no reporta tablas sin RLS.
- [x] 2.3 Escribir una prueba SQL con dos usuarios sembrados que demuestre que A no puede leer, actualizar ni borrar filas de B, y que B tampoco puede insertar filas a nombre de A; verificar ejecutándola con `supabase test db`.
- [x] 2.4 Configurar `@supabase/ssr` (cliente de navegador, cliente de servidor y middleware de refresco de sesión); verificar que una cookie válida mantiene la sesión tras recargar y que una inválida redirige a acceso.
- [x] 2.5 Implementar la pantalla de acceso con enlace mágico, confirmación neutra y manejo de errores traducidos; verificar con una prueba end-to-end contra Supabase local que el enlace crea sesión y que un enlace caducado muestra error accionable.
- [x] 2.6 Proteger el grupo de rutas privadas y conservar la URL solicitada tras autenticarse; verificar que abrir `/recipes/<id>` sin sesión redirige a `/login` y vuelve a la misma ruta después del acceso.
- [x] 2.7 Documentar en `README.md` la creación del proyecto Supabase, las variables de entorno (`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` solo para pruebas, `GEMINI_MODEL`) y cómo aplicar migraciones; verificar que un entorno nuevo arranca siguiendo solo esa guía.
- [x] 2.8 Añadir el acceso como invitado con `signInAnonymously`, botón y aviso en la pantalla de acceso, y verificar con una prueba e2e que entra sin correo, ve la biblioteca y conserva la sesión al recargar.

## 3. Armazón, i18n y navegación

- [x] 3.1 Configurar `next-intl` sin prefijo de ruta, con cookie `konda.locale`, español por defecto y respaldo a español; verificar que una clave ausente en inglés muestra el texto español y no la clave técnica.
- [x] 3.2 Crear `messages/es.json` y `messages/en.json` con todos los textos del armazón y una prueba de paridad de claves; verificar que la prueba falla al añadir una clave solo en español.
- [x] 3.3 Implementar el conmutador ES/EN que actualiza cookie, `profiles.locale` y la interfaz sin recargar; verificar que la elección persiste tras cerrar sesión y volver a entrar.
- [x] 3.4 Construir el shell autenticado con navegación a Biblioteca, Despensa y Ajustes, estado activo, sello 献 con etiqueta accesible y adaptación a móvil; verificar con pruebas de componente y una revisión a 375 px sin desbordamiento horizontal.
- [x] 3.5 Verificar accesibilidad del shell: foco visible, recorrido completo con Tab, activación con Intro y enlace de salto al contenido; documentar el resultado en `docs/accessibility.md`.

## 4. Proveedor de IA y credenciales

- [x] 4.1 Definir con Zod el esquema `RecipeDraft` (título, tiempos, dificultad, ingredientes, pasos, etiquetas, macros estimadas, origen) y sus tipos derivados; verificar con pruebas de casos válidos, incompletos y fuera de formato.
- [x] 4.2 Implementar el registro de proveedores con el contrato `AiProvider` (`validateKey`, `extractRecipe`, `suggestSubstitutions`) y el error `unsupported_provider`; verificar con una prueba que un id desconocido responde 400 sin realizar ninguna llamada de red.
- [x] 4.3 Implementar el proveedor Gemini con `@google/genai`, `responseMimeType` JSON y `responseSchema` derivado de Zod, con modelo configurable y timeout; verificar con pruebas unitarias que un JSON inválido se rechaza y que el timeout produce `timeout`.
- [x] 4.4 Crear los server routes `api/ai/validate`, `api/ai/extract` y `api/ai/substitutions` que exigen sesión, leen `x-ai-key` y `x-ai-provider`, aplican límite por usuario, responden `Cache-Control: no-store` y traducen fallos a códigos; verificar con pruebas de integración para 401 sin sesión, 400 de proveedor y 429 de cuota.
- [x] 4.5 Añadir una prueba que inspecciona logs y respuestas ante errores y confirma que la clave nunca aparece; verificar que la prueba falla si se registra la cabecera completa.
- [x] 4.6 Construir la pantalla de ajustes de IA con alta, reemplazo, validación, vista de últimos caracteres y eliminación de la clave; verificar con pruebas de componente que el valor completo nunca se vuelve a mostrar.
- [x] 4.7 Verificar que la clave no se persiste fuera del navegador: prueba que revisa las tablas de Supabase y las cookies tras configurarla, y que tras eliminarla las funciones de IA quedan bloqueadas con enlace a ajustes.
- [x] 4.8 Documentar en `docs/ai-provider.md` el contrato, cómo añadir un proveedor nuevo y qué garantías de privacidad se ofrecen; verificar que el documento incluye un ejemplo de implementación ficticio que compila.

## 5. Ingesta de recetas

- [x] 5.1 Construir la pantalla de captura con entrada de URL o texto, validación de dominio admitido y rechazo previo de TikTok/Instagram con enlace a la captura por texto; verificar con pruebas unitarias de validación y una prueba de componente del mensaje.
- [x] 5.2 Implementar el flujo de extracción que llama a `api/ai/extract` y muestra progreso, timeout y reintento; verificar con un proveedor simulado que un fallo no deja la interfaz bloqueada.
- [x] 5.3 Añadir la detección de duplicados por `source_url` del mismo usuario antes de llamar al proveedor, con opción de abrir la receta existente o continuar; verificar con una prueba de integración con dos capturas de la misma URL.
- [x] 5.4 Construir la revisión del borrador con todos los campos extraídos, marcas de "al gusto" y de macros estimadas, y acciones de confirmar o descartar; verificar que descartar no crea ninguna fila.
- [x] 5.5 Persistir la receta confirmada en una transacción que incluye receta, ingredientes y pasos, y bloquea el guardado si el esquema no valida; verificar con una prueba que un borrador inválido no deja registros huérfanos.
- [x] 5.6 Traducir y probar los estados de error de ingesta (clave inválida, cuota, proveedor no disponible, timeout, vídeo sin receta); verificar que cada uno muestra un mensaje distinto y una acción siguiente.
- [x] 5.7 Obtener la transcripción del vídeo con `yt-dlp` cuando Gemini deniegue la URL, procesarla como texto y verificar con pruebas del parser y una ejecución real sobre un vídeo con subtítulos.

## 6. Biblioteca de recetas

- [x] 6.1 Implementar la consulta del listado por usuario con las tarjetas del Menu Board (título, tiempo total, dificultad, etiquetas) y el estado vacío con acceso a la captura; verificar con datos sembrados y con una cuenta sin recetas.
- [x] 6.2 Implementar la búsqueda por título e ingredientes con `pg_trgm`, insensible a mayúsculas y acentos; verificar con pruebas que "jamon" encuentra "Jamón" y que una búsqueda sin resultados ofrece limpiarla.
- [x] 6.3 Implementar los filtros combinables por tipo de comida, tipo de plato y tiempo máximo, con indicación de filtros activos y limpieza; verificar con pruebas de combinación de dos y tres filtros.
- [x] 6.4 Construir el detalle de receta con tiempos, dificultad, ingredientes, pasos, etiquetas, estimaciones señaladas, enlace de origen y acceso al Service Mode; verificar que una receta ajena o inexistente responde como no encontrada sin filtrar datos.
- [x] 6.5 Implementar la eliminación con confirmación explícita y retirada inmediata de la biblioteca y de las sugerencias; verificar con una prueba que cancelar no borra y que confirmar elimina ingredientes y pasos en cascada.

## 7. Despensa

- [x] 7.1 Implementar la normalización de ingredientes (minúsculas, sin acentos, singular aproximado ES/EN) y su uso compartido entre escritura y comparación; verificar con pruebas de casos como "Tomates", "jamón" y "eggs".
- [x] 7.2 Construir el alta, edición y borrado de ingredientes con validación de nombre obligatorio y actualización de cantidad ante duplicado; verificar con pruebas de integración que no se crean duplicados por nombre normalizado.
- [x] 7.3 Implementar el ranking de recetas cocinables con grupos "listas" y "casi listas" (hasta dos faltantes), cálculo de faltantes y orden por cobertura y tiempo; verificar con una prueba de tres recetas y una despensa conocida.
- [x] 7.4 Implementar los estados sin despensa y sin recetas con invitaciones claras en lugar de listas vacías; verificar con pruebas de componente.
- [x] 7.5 Integrar las sustituciones sugeridas por IA como capa opcional, marcadas como sugerencias y sin modificar receta ni despensa; verificar que un fallo del proveedor mantiene el ranking y solo degrada esa sección.
- [x] 7.6 Verificar el aislamiento de la despensa con dos usuarios: cada uno ve solo sus ingredientes y su ranking; documentar el resultado en `docs/security.md`.

## 8. Service Mode

- [x] 8.1 Modelar la sesión de cocina (paso actual, timers con `endsAt`, checklist, `updatedAt`) y persistirla en `localStorage` por receta; verificar con pruebas unitarias de serialización y migración de estado incompleto.
- [x] 8.2 Construir la vista a pantalla completa con un paso por pantalla, indicador de posición, avance, retroceso y cierre de sesión; verificar con pruebas de componente que el estado de cada paso se conserva al navegar.
- [x] 8.3 Implementar iniciar, pausar y reiniciar el temporizador del paso, con aviso visual y sonoro al llegar a cero; verificar con temporizadores falsos que el aviso se dispara una sola vez.
- [x] 8.4 Recalcular el tiempo restante desde `endsAt` al recuperar el foco y tras una recarga; verificar con una prueba que simula el cambio de pestaña y comprueba que no hay desfase.
- [x] 8.5 Implementar la checklist de mise en place con progreso, marcado y desmarcado; verificar que el progreso se conserva al navegar entre pasos y tras una recarga.
- [x] 8.6 Implementar la salida controlada con opciones de conservar o descartar la sesión, y el bloqueo de inicio cuando la receta no tiene pasos; verificar ambos casos con pruebas de componente.
- [x] 8.7 Cubrir el flujo completo con Playwright: iniciar sesión, abrir receta, iniciar Service Mode, avanzar dos pasos, recargar y comprobar que se retoma el paso y el temporizador.

## 9. Integración y entrega

- [x] 9.1 Ejecutar la suite completa (`npm run lint`, `npm run typecheck`, `npm run test`, `npm run test:e2e`) contra Supabase local y corregir cualquier fallo; verificar que la ejecución termina en verde desde un checkout limpio.
- [x] 9.2 Revisar la paridad ES/EN de todos los mensajes añadidos durante la implementación y verificar que la prueba de claves y la revisión manual de las cinco vistas principales no encuentran texto sin traducir.
- [x] 9.3 Ejecutar una revisión de accesibilidad sobre las vistas principales (acceso, biblioteca, detalle, despensa, Service Mode) con teclado y lector de pantalla; registrar hallazgos y correcciones en `docs/accessibility.md`.
- [x] 9.4 Revisar el rendimiento de la biblioteca y del Service Mode (Lighthouse en local, sin animaciones bloqueando la interacción); documentar métricas y cualquier deuda aceptada en `docs/performance.md`.
- [x] 9.5 Completar `README.md` con el flujo de desarrollo, la creación del proyecto Supabase, las variables de entorno, las migraciones y los comandos de prueba; verificar que una persona nueva puede levantar la app siguiendo solo el documento.

## Workflow follow-up

- Archivar el cambio con `openspec archive build-konda-mvp` una vez implementado y revisado.
- Verificar el resultado archivado en `openspec/specs/` y que la validación global sigue pasando.
