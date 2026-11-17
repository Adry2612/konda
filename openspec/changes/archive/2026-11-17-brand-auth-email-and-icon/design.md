# Design

## Context

- El acceso usa `supabase.auth.signInWithOtp({ email, options: { emailRedirectTo } })`; el destino es `/auth/callback?next=…` y ese handler intercambia `?code=` con `exchangeCodeForSession`. Ver `proposal.md` para la motivación.
- El proyecto usa Supabase alojado: no hay `supabase/config.toml` ni `supabase/functions`. La plantilla **Magic Link** y el SMTP viven en el dashboard.
- Activos actuales: `public/konda-red.png` (sello rojo, 128×128), `public/konda-logo.png` (variante oscura, 128×128), `app/icon.png` (256×256), `app/apple-icon.png` (180×180) y `app/favicon.ico` (48×48).
- La cabecera autenticada ya usa `konda-red.png`; el login y los iconos de app usan la variante oscura.
- Los tokens visuales están en `app/globals.css`: `canvas #121212`, `surface #1e1e20`, `ink #f4f4f5`, `accent #e63946`, `on-accent #0b0b0c`, `accent-ink #f58a93`.

## Goals / Non-Goals

**Goals:**

- Versionar una plantilla HTML del correo de acceso, en español y con la identidad de Konda.
- Usar el sello rojo como icono de app/pestaña y como logo del acceso, sin tocar la cabecera que ya lo usa.
- Dejar instrucciones reproducibles para pegar la plantilla y resolver el logo en clientes de correo.
- Mantener el flujo de autenticación y el enlace de un solo uso intactos.

**Non-Goals:**

- Configurar un remitente propio o un dominio de correo.
- Correo bilingüe o Send Email Hook.
- Rediseñar el sello, crear arte nuevo o cambiar la cabecera.
- Cambiar caducidad del OTP, límites de envío, `/auth/callback` o `signInWithOtp`.

## Decisions

### 1. Plantilla versionada en `supabase/email-templates/magic-link.html`

El HTML se guarda en el repositorio y se pega manualmente en *Authentication → Emails → Magic Link*.

- **Por qué**: deja el diseño revisable y versionado sin añadir despliegue; el dashboard sigue siendo la fuente de configuración.
- **Alternativas descartadas**: Send Email Hook con Edge Function (más alcance, secretos y despliegue); dejar el HTML solo en la documentación (se desincroniza del archivo real).

### 2. HTML autocontenido con tablas y estilos inline

La plantilla usa un contenedor al 100 %, una tabla centrada de 560 px, `role="presentation"`, atributos `bgcolor` y estilos inline. No depende de Tailwind, variables CSS ni `<style>`.

- **Por qué**: los clientes de correo eliminan hojas de estilo y no entienden los tokens; Outlook necesita tablas y estilos inline.
- **Detalle**: los colores se transcriben de los tokens y las transparencias se aplanan a sólidos equivalentes (por ejemplo, `line` al 10 % sobre `surface`). El botón usa `accent` con texto `on-accent` y radio de 6 px; el texto de cuerpo usa `ink` sobre `surface`; el pie usa `ink-muted` sobre `canvas`.
- **Tipografía**: pila de sistema para el cuerpo y Georgia para el nombre Konda; no se cargan fuentes externas.
- **Alternativas descartadas**: `<style>` embebido (se elimina en Gmail/Outlook); imagen del correo completo (mala accesibilidad y se bloquea).

### 3. Sello vectorial en HTML, sin imágenes ni SVG

El sello es un cuadrado carmesí con el carácter `献`, `role="img"` y `aria-label="Konda"`, dibujado con una celda de tabla y estilos inline.

- **Por qué**: Gmail y Outlook no muestran SVG ni imágenes remotas por defecto; una celda con el carácter y `bgcolor` se ve siempre y es el equivalente vectorial más fiel que admite el correo.
- **Alternativas descartadas**: SVG inline o `<img src="…svg">` (Gmail y Outlook lo eliminan); PNG remoto `{{ .SiteURL }}/konda-red.png` (se bloquea hasta pulsar «Mostrar imágenes»); data URI (Gmail no la muestra); adjunto CID (requiere Send Email Hook y un proveedor con dominio verificado).

### 4. Mantener `{{ .ConfirmationURL }}`

El botón y la URL en texto usan la variable estándar del enlace mágico.

- **Por qué**: el callback actual espera `?code=`; cambiar a `{{ .TokenHash }}` obligaría a adaptar `/auth/callback` y el intercambio de sesión.
- **Detalle**: no se muestra el OTP de 6 dígitos porque la interfaz de acceso no tiene un campo para introducirlo; añadirlo sería otro cambio.
- **Alternativas descartadas**: flujo con `token_hash` (fuera de alcance); enlace propio a `/auth/confirm` (no existe en el proyecto).

### 5. Sello rojo como icono de app, pestaña y acceso

Se sustituyen `app/icon.png`, `app/apple-icon.png` y `app/favicon.ico` por derivados de `konda-red` (o se retira el `.ico` y Next.js usa `icon.png` como favicon), y el login pasa a usar `/konda-red.png`.

- **Por qué**: unifica la marca entre pestaña, pantalla de inicio, acceso y cabecera, y elimina la variante oscura como icono.
- **Detalle**: `BrandSeal` se mantiene como sello decorativo compuesto con el carácter y el color de acento; no se convierte en imagen.
- **Alternativas descartadas**: mantener la variante oscura en el login (sigue la incoherencia); usar un SVG nuevo (no hay máster vectorial en el repositorio).

### 6. Documentación y verificación en el repositorio

Se añade `docs/email-templates.md` con pasos de configuración, variables disponibles, requisito de *Site URL*, nota sobre SMTP y reversión. Se enlaza desde el README.

- **Por qué**: la plantilla se aplica a mano; sin instrucciones, el cambio se pierde en el siguiente proyecto.
- **Verificación**: una prueba unitaria lee el HTML y comprueba el enlace `{{ .ConfirmationURL }}`, el sello, el idioma, una sola cabecera principal y la ausencia de `<script>`, `<img>` y `<svg>`; el login se cubre con una comprobación del `src` del logo. El contraste de los pares usados se valida con los tokens existentes.

## Risks / Trade-offs

- **El carácter `献` depende de una fuente CJK del cliente** → se declara una pila con Hiragino Mincho, Songti y Noto Serif CJK; si no existe, el resto del correo sigue siendo legible y el nombre accesible identifica a Konda.
- **El máster del sello solo tiene 128 px y el icono de app pide 256 px** → se genera desde el activo disponible; si existe un máster mayor, se reexporta antes de cerrar el cambio.
- **Los clientes de correo pueden invertir colores en modo oscuro** → se declaran colores explícitos y `color-scheme`; se prueba en Gmail, Apple Mail y Outlook antes de cerrar.
- **La plantilla del dashboard se desincroniza del archivo versionado** → el README y `docs/email-templates.md` indican que el HTML del repo es la fuente y cómo volver a pegarlo.
- **El correo queda solo en español** → es la decisión de este cambio; si más adelante se necesita EN, se aborda con Send Email Hook.
- **El remitente sigue siendo el de Supabase** → se documenta que cambiarlo exige SMTP propio; no forma parte de este cambio.

## Migration Plan

1. Crear la plantilla y la documentación.
2. Sustituir los iconos y el logo del login; retirar `konda-logo.png` solo si no quedan referencias.
3. Ejecutar `npm run lint`, `npm run typecheck`, `npm run test` y `npm run build`.
4. En el dashboard: pegar la plantilla en *Magic Link*, confirmar que *Site URL* es el dominio público y enviar un correo de prueba a una cuenta real.
5. Reversión: restaurar la plantilla anterior en el dashboard y los activos previos; no hay cambios de datos ni de esquema.

## Open Questions

Ninguna. Si aparece un máster del sello a más resolución, se usa para regenerar los iconos sin cambiar el enfoque.
