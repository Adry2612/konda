# Acceso con Google

Konda usa Google OAuth como acceso principal. Google no envía correos de acceso; Supabase crea o recupera la cuenta y el callback de la app intercambia el `?code=`.

El enlace mágico queda desactivado por defecto. Su código y su plantilla se conservan para cuando haya dominio y SMTP.

## 1. Crear el cliente OAuth en Google Cloud

1. Abre [Google Cloud Console](https://console.cloud.google.com/) y crea o selecciona un proyecto.
2. Ve a **APIs y servicios → Pantalla de consentimiento OAuth**.
   - Tipo de usuario: **Externo**.
   - Nombre de la app: `Konda`.
   - Correo de asistencia y correo del desarrollador: tu dirección.
   - Ámbitos: `openid`, `email` y `profile` (o `userinfo.email` y `userinfo.profile`).
   - Guarda.
3. Mientras la app esté en modo **Prueba**, añade tu cuenta en **Usuarios de prueba**. Para que entre cualquier persona, publica la pantalla de consentimiento.
4. Ve a **APIs y servicios → Credenciales → Crear credenciales → ID de cliente de OAuth**.
   - Tipo de aplicación: **Aplicación web**.
   - Nombre: `Konda web`.
   - **Orígenes JavaScript autorizados**:
     - `http://localhost:3000`
     - `https://<tu-dominio-de-producción>`
   - **URIs de redirección autorizados**:
     - `https://<project-ref>.supabase.co/auth/v1/callback`
5. Copia el **Client ID** y el **Client Secret**.

> La URI de redirección es la de Supabase, no la de la app. La encuentras en *Supabase → Project Settings → API → Project URL*: sustituye `<project-ref>` por el subdominio del proyecto. Si usas proyectos distintos para desarrollo y producción, añade la URI de cada uno.

## 2. Activar Google en Supabase

1. Abre el proyecto en el dashboard de Supabase.
2. Ve a **Authentication → Providers → Google**.
3. Activa el proveedor y pega el **Client ID** y el **Client Secret**.
4. Guarda.

## 3. Configurar las URLs de Supabase

En **Authentication → URL Configuration**:

- **Site URL**: `https://<tu-dominio-de-producción>`.
- **Redirect URLs**:
  - `http://localhost:3000/**`
  - `http://localhost:3001/**`
  - `https://<tu-dominio-de-producción>/**`

La app construye el retorno con `window.location.origin`, así que localhost vuelve a localhost y producción vuelve a producción, siempre que el origen esté en la lista.

## 4. Variables de entorno

No hay secretos nuevos en la app: el Client Secret vive en Supabase. El único flag relacionado es:

```bash
# Opcional: reactiva el formulario de enlace mágico (requiere SMTP propio)
NEXT_PUBLIC_AUTH_EMAIL_ENABLED=false
```

Déjalo en `false` o sin definir para el acceso con Google e invitado.

## 5. Probar

### Local

1. `npm run dev`.
2. Abre `http://localhost:3000/login`.
3. Pulsa **Continuar con Google** y elige una cuenta.
4. Deberías volver a la ruta solicitada con la sesión iniciada.

### Producción

1. Despliega en Vercel y copia el dominio de **Project → Domains**.
2. Añade ese dominio a los orígenes de Google y a las Redirect URLs de Supabase.
3. Repite la prueba en el dominio público.

## 6. Problemas habituales

- **`redirect_uri_mismatch`**: la URI de Google no coincide exactamente con `https://<project-ref>.supabase.co/auth/v1/callback`. No pongas la ruta de la app.
- **`access_denied`**: la pantalla de consentimiento sigue en modo prueba y tu cuenta no está en la lista, o la app no está publicada.
- **`Unsupported provider`**: Google no está activado en *Authentication → Providers*.
- **Vuelve a localhost desde producción**: falta el dominio de producción en *Redirect URLs* y Supabase usa *Site URL* como respaldo.
- **La persona no tiene Google**: puede usar **Probar sin cuenta**, con la advertencia de que la sesión no se recupera al cerrar sesión.

## 7. Cuentas existentes

Supabase vincula automáticamente una identidad de Google a una cuenta existente cuando el correo está verificado. Las cuentas creadas con el enlace mágico quedan verificadas al usarlo, así que conservan sus recetas y su despensa al entrar con Google.

## 8. Reactivar el enlace mágico

1. Configura un SMTP propio en *Authentication → SMTP Settings* (o un Send Email Hook).
2. Activa el proveedor Email en *Authentication → Providers*.
3. Pega la plantilla de `supabase/email-templates/magic-link.html` en *Authentication → Emails → Magic Link*.
4. Define `NEXT_PUBLIC_AUTH_EMAIL_ENABLED=true` y redespliega.

La guía de la plantilla está en [`email-templates.md`](email-templates.md).
