# Proposal

## Why

El acceso por enlace mágico depende del correo integrado de Supabase, que solo entrega a miembros del equipo del proyecto y está limitado a 2 correos por hora. Sin un dominio verificado ni SMTP propio, las personas que no son del equipo no pueden entrar, y el modo invitado pierde los datos al cerrar sesión.

Google OAuth elimina esa dependencia: no envía correos, funciona con la app desplegada y mantiene el aislamiento por `auth.uid()`. El enlace mágico se conserva detrás de un flag para reactivarlo cuando exista un dominio y SMTP.

## What Changes

- Añadir «Continuar con Google» a la pantalla de acceso con `signInWithOAuth` y el callback existente (`/auth/callback`).
- Mantener «Probar sin cuenta» como alternativa para quien no quiera usar Google.
- Ocultar por defecto el formulario de enlace mágico; conservar su código, textos y plantilla detrás de `NEXT_PUBLIC_AUTH_EMAIL_ENABLED`.
- Actualizar los textos de acceso, el tratamiento de errores del callback y la documentación de configuración de Google Cloud y Supabase.
- No se toca RLS, el esquema, las rutas privadas ni el modelo de datos.

## Capabilities

### New Capabilities

Ninguna.

### Modified Capabilities

- `user-accounts`: se añade el acceso con Google, se mantiene el invitado y el enlace mágico pasa a estar desactivado por defecto y disponible mediante un flag.

## Impact

- `app/(auth)/login/page.tsx`, `app/(auth)/login/login-form.tsx`, `app/auth/callback/route.ts`, `messages/es.json` y `messages/en.json`.
- Nueva guía `docs/auth-google.md`; actualización de `README.md`, `docs/security.md` y `docs/email-templates.md`.
- `.env.example` con `NEXT_PUBLIC_AUTH_EMAIL_ENABLED`.
- Pruebas unitarias del formulario de acceso y actualización de las e2e de acceso.
- Configuración externa: cliente OAuth en Google Cloud y proveedor Google activado en Supabase.
