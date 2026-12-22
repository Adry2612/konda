# Plantillas de correo

> El acceso por enlace mágico está desactivado por defecto. Esta plantilla se conserva para cuando haya un SMTP propio; el acceso principal es Google. Para reactivarlo, define `NEXT_PUBLIC_AUTH_EMAIL_ENABLED=true` y sigue los pasos de [`auth-google.md`](auth-google.md#8-reactivar-el-enlace-mágico).

La plantilla del correo de acceso por enlace mágico está versionada en el repositorio:

```text
supabase/email-templates/magic-link.html
```

Supabase la envía cuando la aplicación llama a `signInWithOtp`. El HTML del repositorio es la fuente de verdad; el dashboard solo guarda una copia aplicada. Si cambias la plantilla, actualiza el archivo y vuelve a pegarlo.

## Aplicar la plantilla

1. Abre el proyecto en el dashboard de Supabase.
2. Ve a **Authentication → Emails → Magic Link**.
3. Pega el contenido completo de `supabase/email-templates/magic-link.html` en el cuerpo.
4. Usa un asunto coherente, por ejemplo: `Entra en Konda`.
5. Guarda y envía un correo de prueba a una dirección real.

No cambies el enlace `{{ .ConfirmationURL }}`: la aplicación intercambia el `?code=` en `/auth/callback`. Tampoco añadas el código de un solo uso `{{ .Token }}`; la pantalla de acceso no tiene un campo para introducirlo.

> El aviso de SMTP del dashboard no impide editar la plantilla. El correo integrado de Supabase solo entrega a miembros del equipo del proyecto y tiene un límite de 2 correos por hora. Para enviar a cualquier persona necesitas SMTP propio o un Send Email Hook.

## Entornos y redirecciones

La aplicación envía `emailRedirectTo` con `window.location.origin`, así que el enlace vuelve al mismo entorno desde el que se solicitó. Supabase solo respeta ese destino si está en la lista de **Redirect URLs**; si no, usa **Site URL** como respaldo. Por eso, si *Site URL* es `http://localhost:3000`, todos los enlaces acaban en localhost.

Configuración recomendada:

- **Site URL**: la URL canónica de producción, por ejemplo `https://konda.example`.
- **Redirect URLs**: `http://localhost:3000/**`, `http://localhost:3001/**`, `https://konda.example/**` y las URLs de preview de Vercel que uses.

Con eso, un enlace solicitado desde localhost vuelve a localhost y uno solicitado desde producción vuelve a producción. Si usas proyectos de Supabase distintos para desarrollo y producción, configura cada uno con su propia Site URL y su lista de Redirect URLs.

## El sello en el correo

El sello se dibuja con HTML: un cuadrado carmesí con el carácter `献`, `role="img"` y `aria-label="Konda"`. No es una imagen remota ni SVG, así que se ve aunque el cliente bloquee imágenes o no admita SVG.

Gmail y Outlook no muestran SVG (ni inline ni como `<img src="…svg">`), así que no es una opción para el correo. Si en el futuro usas un Send Email Hook con un proveedor de correo, puedes adjuntar el PNG como imagen inline (CID) y usar `<img src="cid:konda-logo">`.

## Variables disponibles

| Variable | Uso |
| --- | --- |
| `{{ .ConfirmationURL }}` | Enlace mágico completo con el `redirect_to` de la aplicación. Es el que usa la plantilla. |
| `{{ .SiteURL }}` | Site URL configurada en el proyecto. La plantilla actual no la usa para el sello. |
| `{{ .RedirectTo }}` | Destino solicitado por la aplicación. |
| `{{ .Email }}` | Dirección que solicitó el acceso. |
| `{{ .Token }}` | Código OTP de 6 dígitos. No se usa en esta plantilla. |
| `{{ .TokenHash }}` | Hash para flujos server-side. No se usa en esta plantilla. |

## Remitente

La plantilla cambia el contenido, no quién envía el correo. Con el correo integrado de Supabase el remitente lo determina el proveedor y la cuota es reducida. Para usar un remitente propio (`Konda <hola@tudominio.com>`) configura un SMTP en **Authentication → SMTP Settings**.

## Probar

1. Confirma que *Site URL* y las *Redirect URLs* incluyen el dominio desde el que pruebas.
2. Solicita el enlace desde `/login`.
3. Revisa el correo en Gmail, Apple Mail y Outlook, con imágenes cargadas y bloqueadas.
4. Comprueba que el enlace abre `/auth/callback`, inicia sesión y respeta la ruta `next`.

## Reversión

1. Guarda o copia la plantilla anterior antes de cambiarla.
2. Para revertir, pega de nuevo la plantilla anterior en **Authentication → Emails → Magic Link**.
3. Restaura el archivo versionado con el mismo contenido para que el repositorio y el dashboard vuelvan a coincidir.

## Verificación automática

`tests/unit/email-template.test.ts` comprueba que la plantilla conserva el enlace mágico, el sello, el idioma, una sola cabecera principal, los colores del tema y la ausencia de scripts y códigos OTP en claro.
