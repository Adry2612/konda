# Acceso y enlace mágico

## Flujo

1. La persona introduce su correo en `/login` y Supabase envía el enlace mágico.
2. El enlace del correo pasa por Supabase y vuelve a `/auth/callback?code=…&next=…`.
3. El callback canjea el código, fija las cookies de sesión y redirige a
   `/auth/return?next=…`.
4. `/auth/return` avisa a cualquier pestaña de Konda ya abierta, espera un acuse
   e intenta cerrarse. Si no hay pestaña o el cierre se bloquea, navega al
   destino en la misma pestaña.
5. `AuthTabBridge`, montado en el layout raíz, escucha el aviso, toma el foco,
   navega al destino y responde con el acuse.

## Mejor esfuerzo

Los navegadores no permiten que una pestaña abierta desde un enlace externo se
cierre a sí misma si no fue abierta por un script. Por eso el comportamiento es
de mejor esfuerzo:

- Si hay una pestaña existente y responde, se intenta cerrar la nueva.
- Si el cierre se bloquea, la pestaña nueva sigue en el destino; no se muestra
  ningún error ni se pierde la sesión.
- Si no hay ninguna pestaña existente, la nueva completa el acceso con
  normalidad.

Los mensajes entre pestañas solo contienen la ruta de destino y un identificador
efímero. Nunca incluyen tokens, códigos ni datos de sesión: las cookies ya las
fijó el callback.

## Respaldo

La coordinación usa `BroadcastChannel` y, como respaldo, el evento `storage` de
`localStorage`. Si ninguno está disponible, la pestaña nueva navega directamente
al destino tras un margen corto.

## Errores

- Enlace sin código: `/login?error=missing_code`.
- Enlace caducado o ya usado: `/login?error=expired`.

En ambos casos no se notifica a otras pestañas ni se crea sesión.

## Verificación

```bash
npx vitest run tests/unit/auth-tab-return.test.ts \
  tests/unit/components/auth-return-client.test.tsx \
  tests/unit/components/auth-tab-bridge.test.tsx
npx playwright test tests/e2e/auth.spec.ts
```

La comprobación manual con dos pestañas consiste en abrir Konda en una pestaña,
solicitar un enlace, abrirlo desde el correo y confirmar que la pestaña original
toma el foco. Si el navegador no permite cerrar la nueva, ambas deben terminar
en el mismo destino sin errores.
