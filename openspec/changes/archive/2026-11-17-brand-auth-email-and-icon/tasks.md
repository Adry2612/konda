# Tasks

## 1. Plantilla del correo

- [x] 1.1 Crear `supabase/email-templates/magic-link.html` autocontenido: tabla centrada de 560 px, estilos inline, `lang="es"`, colores de los tokens (`canvas`, `surface`, `ink`, `ink-muted`, `accent`, `on-accent`, `accent-ink`), sello vectorial en HTML con `aria-label="Konda"`, botón «Entrar en Konda», URL en texto y pie; usar `{{ .ConfirmationURL }}` y no depender de imágenes remotas ni SVG. Verificar que el archivo existe y que `grep` encuentra el enlace, el sello y el idioma.
- [x] 1.2 Añadir `tests/unit/email-template.test.ts` que lea la plantilla y compruebe `{{ .ConfirmationURL }}`, el sello `献` con `aria-label="Konda"`, `lang="es"`, un único `<h1>`, ausencia de `<script>`, ausencia de `<img>`, ausencia de `<svg>` y ausencia de `{{ .Token }}`; verificar con `npx vitest run tests/unit/email-template.test.ts`.
- [x] 1.3 Crear `docs/email-templates.md` con los pasos de *Authentication → Emails → Magic Link*, el requisito de *Site URL*, la nota de SMTP para cambiar el remitente, las variables disponibles y la reversión a la plantilla anterior; enlazarlo desde la sección de Supabase del README y verificar que las rutas enlazadas existen.

## 2. Icono y logo de la app

- [x] 2.1 Generar `app/icon.png` (256×256) y `app/apple-icon.png` (180×180) a partir de `public/konda-red.png`, y regenerar `app/favicon.ico` (48×48) o retirarlo para que Next.js use `app/icon.png` como favicon si no hay herramienta para `.ico`; verificar dimensiones y formato con `sips -g pixelWidth -g pixelHeight` y `file`, y comprobar visualmente que muestran el sello rojo.
- [x] 2.2 Cambiar el logo de `app/(auth)/login/page.tsx` a `/konda-red.png`, mantener `alt="Konda"` y el tamaño de 64 px; verificar con una aserción en `tests/e2e/auth.spec.ts` de que el `src` termina en `konda-red.png` y ejecutar esa spec.
- [x] 2.3 Comprobar que `public/konda-logo.png` no tiene referencias y retirarlo; verificar con `grep -rn "konda-logo" app components public tests docs README.md` sin resultados y con el login y el icono renderizando.
- [x] 2.4 Añadir a `docs/accessibility.md` la nota de que el sello del acceso es una imagen con nombre accesible y que los iconos de app/pestaña usan el sello rojo; verificar que el texto coincide con la implementación de `login/page.tsx` y `app/icon.png`.

## 3. Verificación de integración

- [x] 3.1 Ejecutar `npm run lint`, `npm run typecheck`, `npm run test` y `npm run build`; verificar que todo pasa sin cambios en `signInWithOtp`, `/auth/callback`, variables de entorno ni dependencias.
- [x] 3.2 Ejecutar las e2e de acceso y responsive (`tests/e2e/auth.spec.ts` y `tests/e2e/responsive.spec.ts`); verificar que el logo rojo aparece en el acceso y que no hay desbordamiento a 375, 768 y 1280 px.

## Workflow follow-up

- Pegar la plantilla en *Authentication → Emails → Magic Link* cuando *Site URL* apunte al dominio público y enviar un correo real; comprobar Gmail, Apple Mail y Outlook, incluido el caso de imágenes bloqueadas.
- Archivar el cambio después de la revisión visual y de confirmar que la plantilla del dashboard coincide con la versionada.
