# Tasks

## 1. Enlace mágico y coordinación de pestañas

- [x] 1.1 Extraer a `lib/auth/tab-return.ts` los nombres del canal, el formato del mensaje (solo destino) y el emparejamiento por identificador; añadir pruebas unitarias del handshake y de la validación de `next`; verificar con `npx vitest run tests/unit/auth-tab-return.test.ts`.
- [x] 1.2 Crear la página cliente `/auth/return` que publica el mensaje, espera el acuse, intenta `window.close()` y navega al destino como reserva; verificar con pruebas unitarias del flujo con canal simulado y con una comprobación manual de que sin pestaña existente llega al destino.
- [x] 1.3 Añadir `AuthTabBridge` al layout raíz para escuchar `BroadcastChannel` y el evento `storage`, enfocar la pestaña y navegar al destino una sola vez; verificar con una prueba unitaria de mensaje duplicado y con `tests/e2e/auth.spec.ts`.
- [x] 1.4 Cambiar `app/auth/callback/route.ts` para redirigir a `/auth/return?next=…` conservando los errores de enlace ausente o caducado; verificar que el canje de sesión y las cookies siguen igual y que el callback no expone tokens en la URL de retorno.
- [x] 1.5 Documentar en `docs/auth.md` el mejor esfuerzo, el límite de los navegadores para cerrar pestañas y la degradación; verificar que los pasos descritos coinciden con el callback y la página de retorno.

## 2. Menú visual de filtros y portadas

- [x] 2.1 Añadir a `public/filter-covers/` una portada WebP 4:3 por cada categoría de `DISH_CATEGORIES`, con dirección visual común y sin texto; verificar formato, dimensiones y peso con `file` y `du`, y que existan las 14 rutas.
- [x] 2.2 Crear el menú de filtros como diálogo accesible con rejilla de portadas, «Todas», tiempo de comida, tipo de plato, tiempo máximo, búsqueda, chips activos y acciones de aplicar/limpiar; verificar con pruebas unitarias de selección, combinación y limpieza en `tests/unit/components/library-filters.test.tsx`.
- [x] 2.3 Integrar el menú en la cabecera de la biblioteca y mantener el estado en la URL con `filtersToParams`; verificar que recargar conserva los filtros y que una portada ausente muestra la reserva con su nombre.
- [x] 2.4 Añadir los textos ES/EN del menú, las etiquetas de portada y los estados vacíos manteniendo las mismas claves en ambos catálogos; verificar con la prueba de paridad de mensajes existente.
- [x] 2.5 Ampliar `tests/e2e/library.spec.ts` y `tests/e2e/responsive.spec.ts` para abrir el menú, filtrar por portada, limpiar y comprobar 375/768/1280 px sin desbordamiento; ejecutar ambas specs.
- [x] 2.6 Documentar el menú, las portadas y su foco en `docs/accessibility.md` y `docs/responsive.md`; verificar que el texto coincide con los escenarios de la spec.

## 3. Captura compacta y pendientes en la biblioteca

- [x] 3.1 Retirar `pendingCount` y el enlace a pendientes de `MarkdownImport`, `SourceTicket` y `CaptureFlow`, y reducir el `textarea` de `min-h-56` a `min-h-40` sin cambiar el resto de estilos; verificar con `tests/unit/components/capture-flow.test.tsx` y `tests/unit/components/markdown-import.test.tsx`.
- [x] 3.2 Añadir a la cabecera de `app/(app)/page.tsx` el enlace a pendientes con el contador de `countPendingRecipes()`; verificar con una prueba unitaria del componente de cabecera o e2e de `tests/e2e/markdown-import.spec.ts`.
- [x] 3.3 Actualizar `messages/es.json` y `messages/en.json` para retirar las claves del contador de captura y añadir las de la biblioteca; verificar la paridad de claves.
- [x] 3.4 Actualizar `docs/markdown-import.md` para indicar que la cola se consulta desde la biblioteca; verificar que las capturas o pasos documentados existen.

## 4. Sugerencias de ingredientes en la despensa

- [x] 4.1 Crear `lib/ingredients/catalog.ts` con ingredientes comunes en ES/EN, alias normalizados y una función de búsqueda por prefijo/subcadena; verificar con `tests/unit/ingredient-catalog.test.ts`.
- [x] 4.2 Añadir una consulta de servidor que devuelva los nombres distintos de `recipe_ingredients` y `pantry_items` del usuario, deduplicados por `normalized_name` y limitados; verificar con una prueba unitaria con Supabase simulado y comprobar que no se añade ninguna migración.
- [x] 4.3 Crear el combobox de ingredientes y conectarlo a `PantryManager` sin impedir el nombre libre; verificar con `tests/unit/components/pantry-manager.test.tsx` los casos de sugerencia, selección, texto libre y sin coincidencias.
- [x] 4.4 Cubrir el teclado y el anuncio ARIA del combobox (flechas, Intro, Escape, salida del campo) en la prueba unitaria y en `tests/e2e/pantry.spec.ts`; ejecutar la spec.
- [x] 4.5 Documentar el catálogo, el historial y la prioridad de sugerencias en `docs/pantry.md`; verificar que los ejemplos coinciden con las pruebas.

## 5. Verificación de integración

- [x] 5.1 Ejecutar `npm run lint`, `npm run typecheck`, `npm run test` y `npm run build`; verificar que todo pasa y que no se añaden dependencias ni migraciones.
- [x] 5.2 Ejecutar `tests/e2e/auth.spec.ts`, `tests/e2e/library.spec.ts`, `tests/e2e/responsive.spec.ts`, `tests/e2e/markdown-import.spec.ts`, `tests/e2e/pantry.spec.ts` y `tests/e2e/accessibility.spec.ts`; registrar cualquier 429 de Supabase y repetir solo las specs afectadas.
- [x] 5.3 Revisar a 375, 768 y 1280 px el menú de filtros, la captura y la despensa; verificar que no hay scroll horizontal, solapes ni etiquetas recortadas y anotar el resultado en `docs/responsive.md`.

## Workflow follow-up

- El cambio `brand-auth-email-and-icon` viaja sin commitear en esta rama; revisarlo, commitearlo por separado y conservar su autoría antes de mezclar.
- Archivar este cambio después de la revisión visual y de la verificación completa.
