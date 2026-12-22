# Tasks

## 1. Acceso con Google

- [x] 1.1 Añadir a `LoginForm` la acción `handleGoogle` con `supabase.auth.signInWithOAuth({ provider: "google", options: { redirectTo } })`, estado pendiente y botón primario «Continuar con Google» con el icono `GoogleLogo`; verificar con una prueba unitaria que llama al proveedor `google` y usa `/auth/callback?next=…`.
- [x] 1.2 Leer `NEXT_PUBLIC_AUTH_EMAIL_ENABLED` en `app/(auth)/login/page.tsx`, pasarlo como `emailEnabled` y renderizar el formulario de correo solo cuando esté activo; verificar que por defecto no aparece el campo de correo y que con el flag activo vuelve a mostrarse.
- [x] 1.3 Actualizar `messages/es.json` y `messages/en.json` con los textos de Google, el subtítulo según el flag y el error de OAuth, manteniendo las mismas claves en ambos catálogos; verificar con `npm run typecheck` y una búsqueda de claves.
- [x] 1.4 Actualizar `app/auth/callback/route.ts` para redirigir a `/login?error=oauth` cuando Supabase devuelva `error` o `error_description`, y mapear ese error en la página de acceso; verificar con una prueba unitaria de la ruta o una e2e del callback.

## 2. Pruebas de acceso

- [x] 2.1 Crear `tests/unit/components/login-form.test.tsx` con el cliente de Supabase y `next/navigation` mockeados: Google visible, correo oculto por defecto, correo visible con `emailEnabled`, invitado funcional y error de Google mostrado; verificar con `npx vitest run tests/unit/components/login-form.test.tsx`.
- [x] 2.2 Actualizar `tests/e2e/auth.spec.ts`: comprobar que el acceso muestra Google e invitado, que el enlace mágico no aparece por defecto y que el flujo de invitado sigue conservando la ruta; ejecutar la spec.

## 3. Documentación y configuración

- [x] 3.1 Crear `docs/auth-google.md` con los pasos de Google Cloud (consentimiento, cliente OAuth, orígenes y redirect URI `https://<ref>.supabase.co/auth/v1/callback`) y de Supabase (proveedor Google, Site URL y Redirect URLs), incluida la prueba local y en producción; verificar que las rutas y variables citadas existen.
- [x] 3.2 Actualizar `README.md`, `.env.example`, `docs/security.md` y `docs/email-templates.md` para reflejar Google como acceso principal, el invitado y el enlace mágico detrás de `NEXT_PUBLIC_AUTH_EMAIL_ENABLED`; verificar que la documentación coincide con el código.

## 4. Verificación de integración

- [x] 4.1 Ejecutar `npm run lint`, `npm run typecheck`, `npm run test` y `npm run build`; verificar que todo pasa sin cambios en RLS, esquema ni rutas privadas.
- [x] 4.2 Ejecutar `tests/e2e/auth.spec.ts` y `tests/e2e/responsive.spec.ts`; verificar el acceso con Google visible, el invitado y la ausencia de desbordamiento a 375, 768 y 1280 px.

## Workflow follow-up

- Crear el cliente OAuth en Google Cloud y activar el proveedor Google en Supabase antes de probar el flujo real.
- Publicar la pantalla de consentimiento de Google para que entren usuarios fuera del modo de prueba.
- Archivar el cambio después de la revisión y de probar local y producción.
