# Proposal

## Why

El correo de acceso que envía Supabase llega con la plantilla genérica y rompe la identidad de Konda justo en el primer contacto con el producto. Además, el icono de la app y el logo del acceso usan la variante oscura mientras la cabecera ya usa el sello rojo, así que la marca no es coherente entre la aplicación y el correo.

## What Changes

- Añadir al repositorio una plantilla HTML versionada del correo **Magic Link** de Supabase, en español y alineada con el tema dark editorial (carbón, blanco roto y carmesí), usando el sello rojo de Konda como logotipo.
- Documentar cómo pegar la plantilla en *Authentication → Emails* y por qué el sello se dibuja en HTML en lugar de usar un SVG o una imagen remota.
- Usar `konda-red` como logotipo de la aplicación: icono de pestaña y de pantalla de inicio (`app/icon.png`, `app/apple-icon.png`, favicon) y logo de la pantalla de acceso.
- Mantener la variante roja en el encabezado autenticado y retirar la variante oscura si queda sin uso.
- No se cambia el remitente, el flujo de autenticación ni el enlace de un solo uso.

## Capabilities

### New Capabilities

Ninguna.

### Modified Capabilities

- `user-accounts`: el correo de acceso SHALL llegar con la identidad visual de Konda y un enlace de un solo uso claramente reconocible.
- `interface-foundation`: el logotipo rojo pasa a ser el icono de la aplicación, de la pestaña y del acceso, además de la marca del encabezado.

## Impact

- Nuevo `supabase/email-templates/magic-link.html` y documentación asociada en `docs/` y `README.md`.
- Activos y vistas de marca: `app/icon.png`, `app/apple-icon.png`, `app/favicon.ico`, `app/(auth)/login/page.tsx` y `public/`.
- Sin cambios en base de datos, RLS, `/auth/callback`, `signInWithOtp`, variables de entorno ni dependencias.
- La plantilla y el remitente se siguen configurando en el dashboard de Supabase; el repositorio solo versiona el HTML y las instrucciones.
