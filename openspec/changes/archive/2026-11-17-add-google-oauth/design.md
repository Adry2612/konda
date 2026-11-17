# Design

## Context

- La pantalla de acceso usa `signInWithOtp` y `signInAnonymously`; el callback `/auth/callback` intercambia `?code=` con `exchangeCodeForSession`. Ver `proposal.md` para la motivación.
- El correo integrado de Supabase solo entrega a miembros del equipo y a 2 correos por hora. No hay dominio verificado ni SMTP.
- La app está desplegada en Vercel y el proyecto de Supabase ya tiene configuradas las Redirect URLs para local y producción.
- `LoginForm` es un componente cliente; `createClient` devuelve el cliente de navegador de Supabase.

## Goals / Non-Goals

**Goals:**

- Entrar con Google sin enviar correos y sin pedir contraseña.
- Mantener el invitado como alternativa.
- Conservar el enlace mágico y su plantilla, desactivados por defecto.
- Dejar una guía reproducible para configurar Google Cloud y Supabase.

**Non-Goals:**

- Añadir contraseñas, recuperación de contraseña o verificación por correo.
- Eliminar el código del enlace mágico o su plantilla.
- Cambiar RLS, el esquema, las rutas privadas o el modelo de datos.
- Configurar un proveedor de correo o un dominio.

## Decisions

### 1. Google OAuth con `signInWithOAuth` y el callback existente

El botón llama a `supabase.auth.signInWithOAuth({ provider: "google", options: { redirectTo } })`, con `redirectTo` construido desde `window.location.origin` y `/auth/callback?next=…`. El callback actual intercambia el `?code=` sin cambios.

- **Por qué**: reutiliza el flujo PKCE y la protección de rutas que ya funcionan para el enlace mágico; no hay que crear endpoints nuevos.
- **Alternativas descartadas**: popup con `skipBrowserRedirect` (más complejo y peor en móvil); OAuth propio sin Supabase (duplica sesión y RLS).

### 2. Enlace mágico detrás de `NEXT_PUBLIC_AUTH_EMAIL_ENABLED`

La página de acceso lee el flag en el servidor y pasa `emailEnabled` a `LoginForm`. Con el flag apagado (valor por defecto) no se renderiza el formulario de correo; con el flag encendido vuelve a mostrarse. El código de `signInWithOtp`, los textos y la plantilla permanecen.

- **Por qué**: permite quitar el acceso por correo ahora sin borrar el trabajo ni romper el flujo futuro cuando exista SMTP/dominio.
- **Alternativas descartadas**: borrar el formulario y el código (pierde la opción futura); dejarlo visible (los usuarios intentarían un flujo que no entrega correos).

### 3. Pantalla de acceso con Google como opción principal

El formulario muestra «Continuar con Google» como acción primaria, un separador y «Probar sin cuenta» como secundaria. El icono `GoogleLogo` de Phosphor acompaña al texto. Cuando el flag de correo está activo, el campo de correo aparece entre Google y el separador.

- **Por qué**: mantiene la jerarquía visual actual y deja claro que el invitado sigue disponible. El icono es decorativo y el texto lleva el nombre accesible.
- **Alternativas descartadas**: dos botones sin jerarquía; ocultar el invitado (perdería la entrada sin cuenta).

### 4. Errores de OAuth accionables

Si `signInWithOAuth` devuelve error, se muestra `errors.googleUnavailable`. Si el callback recibe `error` o `error_description` de Supabase, redirige a `/login?error=oauth`; la página muestra un mensaje específico y mantiene las opciones de reintentar o entrar como invitado.

- **Por qué**: evita exponer detalles del proveedor y ofrece una salida clara.
- **Alternativas descartadas**: mostrar el mensaje crudo de Supabase (puede filtrar detalles); redirigir a una página de error separada (más fricción).

### 5. Vinculación con cuentas existentes

Supabase vincula automáticamente una identidad OAuth a una cuenta existente cuando el correo está verificado. Las cuentas creadas con el enlace mágico ya tienen el correo verificado tras usarlo.

- **Por qué**: las personas que ya usaban Konda conservan sus recetas y su despensa al entrar con Google.
- **Riesgo**: una cuenta con correo sin verificar no se vincula automáticamente; se documenta y se prueba con una cuenta existente antes de publicar.

### 6. Configuración externa documentada

Se añade `docs/auth-google.md` con los pasos de Google Cloud (consentimiento, cliente OAuth, orígenes y redirect URI) y de Supabase (proveedor Google, Site URL y Redirect URLs), además de la prueba local y en producción.

- **Por qué**: el código no basta; sin el cliente OAuth y el proveedor activado, el botón falla.
- **Alternativas descartadas**: solo un comentario en el código (se pierde el contexto de configuración).

## Risks / Trade-offs

- **La pantalla de consentimiento de Google está en modo prueba** → solo entran las cuentas de prueba; hay que publicarla para usuarios reales.
- **Redirect URI mal configurada** → Google devuelve `redirect_uri_mismatch`; la guía indica la URI exacta de Supabase (`https://<ref>.supabase.co/auth/v1/callback`).
- **El flag de correo se activa sin SMTP** → el formulario vuelve pero los correos siguen limitados; se documenta.
- **Personas sin cuenta de Google** → conservan el acceso como invitado, con la advertencia de que sus datos no se recuperan al cerrar sesión.
- **Cuentas antiguas con correo sin verificar** → no se vinculan automáticamente; se recomienda verificar el correo antes de migrar.

## Migration Plan

1. Crear el cliente OAuth en Google Cloud y activar el proveedor Google en Supabase.
2. Configurar Site URL y Redirect URLs para local y producción.
3. Desplegar el código y probar el acceso con una cuenta Google en local y producción.
4. Reversión: desactivar el proveedor Google en Supabase y activar `NEXT_PUBLIC_AUTH_EMAIL_ENABLED=true` si se quiere volver al enlace mágico.

## Open Questions

Ninguna. El dominio de producción se copia de Vercel al configurar Google Cloud y Supabase; la guía usa un marcador de posición.
