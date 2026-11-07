# Tasks

## 1. Base de convenciones

- [x] 1.1 Reescribir `AGENTS.md` adaptado a Konda, conservando el bloque automático de Next.js: estructura `app/`/`components/`/`hooks/`/`lib/`/`types/`/`messages/`, `next-intl`, tokens y fuentes reales, precedencia visual (en un refactor manda la apariencia actual), escala real documentada (9, 10, 11, 12, 14, 16, 18, 20, 24, 30, 36 y 48 px), código limpio, tipado fuerte y excepciones documentadas de `globals.css`; verificar que no menciona `src/`, `useI18n`, `bone` ni Zustand como stack actual y que no exige `text-fs-*` ni migrar tamaños.
- [x] 1.2 Capturar una línea base de estilos computados (`font-size`, `line-height`, `color` y `font-family`) de los elementos clave de las cinco vistas refactorizadas en `tests/e2e/fixtures/visual-freeze.json` y comprobar que `app/globals.css` conserva sus tokens actuales sin añadir `--text-fs-*`; verificar con `npx vitest run tests/unit/design-tokens.test.ts` y lectura de los archivos.
- [x] 1.3 Configurar ESLint con `no-nested-ternary` para `hooks/**`, `types/**` y los cinco archivos refactorizados, dejando el resto exento; verificar con `npm run lint` que la configuración carga y no rompe archivos existentes.

## 2. Captura

- [x] 2.1 Extraer el estado, los efectos y las acciones de `app/(app)/recipes/new/capture-flow.tsx` a `hooks/capture/use-capture-flow.ts` y sus tipos a `types/capture.ts`, devolviendo códigos de error en lugar de textos y sin cambiar tamaños, colores, espaciados ni estructura visual; verificar con `npx vitest run tests/unit/components/capture-flow.test.tsx` que los mensajes visibles no cambian.
- [x] 2.2 Dividir la presentación restante de captura en subcomponentes con una sola responsabilidad (cabecera/comanda, panel de origen, estados y revisión) sin cambiar el JSX visible ni los estilos; verificar con las pruebas de captura y `npx playwright test tests/e2e/capture-experience.spec.ts`.
- [x] 2.3 Añadir pruebas unitarias del hook de captura para modos, conservación de URL/texto, duplicado, error y reintento con `renderHook`; verificar con `npx vitest run tests/unit/hooks/use-capture-flow.test.tsx`.

## 3. Maridaje

- [x] 3.1 Mover `profileChips`, `formatDate` y el mapeo de estados de `components/pairings/pairing-block.tsx` a `lib/pairings/presentation.ts`, y extraer estado, filtros y peticiones a `hooks/pairings/use-pairing-block.ts` con tipos en `types/pairings-ui.ts`, sin cambiar tamaños, colores ni espaciados; verificar con `npx vitest run tests/unit/pairing-catalog.test.ts tests/unit/pairing-engine.test.ts`.
- [x] 3.2 Dividir la presentación de maridaje en subcomponentes (pestañas, panel de perfil, lista de vinos, acompañamientos y postres) manteniendo textos, estructura accesible y estilos; verificar con `npx playwright test tests/e2e/pairings.spec.ts`.
- [x] 3.3 Añadir pruebas del hook de maridaje para cambio de pestaña, filtro de tienda, carga, error y persistencia; verificar con `npx vitest run tests/unit/hooks/use-pairing-block.test.tsx`.

## 4. Service Mode

- [x] 4.1 Extraer la sesión de cocina, timers y persistencia de `app/(cook)/recipes/[id]/cook/service-mode.tsx` a `hooks/cooking/use-service-mode.ts` y sus tipos a `types/service-mode.ts`, conservando `lib/cooking/session.ts` como lógica pura y sin cambiar tamaños, colores ni espaciados; verificar con `npx vitest run tests/unit/cooking-session.test.ts`.
- [x] 4.2 Dividir la presentación de Service Mode en subcomponentes (cabecera, progreso, lista de pasos, temporizadores y mise en place) sin alterar el orden, el comportamiento ni los estilos; verificar con `npx playwright test tests/e2e/cooking.spec.ts`.
- [x] 4.3 Añadir pruebas del hook de Service Mode para avanzar/retroceder, pausar/reanudar timers, marcar ingredientes y equipo, y recargar sesión; verificar con `npx vitest run tests/unit/hooks/use-service-mode.test.tsx`.

## 5. Reproductor social

- [x] 5.1 Mover `formatTime` a `lib/media/format-time.ts` y extraer reproducción, volumen, velocidad, pantalla completa y controles visibles de `components/recipe/social-video-player.tsx` a `hooks/media/use-video-player.ts` con tipos en `types/video-player.ts`, sin cambiar tamaños, colores ni estructura visual; verificar con las pruebas existentes del reproductor y `npm run typecheck`.
- [x] 5.2 Dividir la presentación del reproductor en controles, superposición de título y botón central manteniendo `aria-label`, teclado, temas y estilos; verificar con `npx playwright test tests/e2e/recipe-screen.spec.ts`.
- [x] 5.3 Añadir pruebas de `formatTime` y del hook del reproductor para límites, pausa, cambio de velocidad y salida de pantalla completa; verificar con `npx vitest run tests/unit/media-format-time.test.ts tests/unit/hooks/use-video-player.test.tsx`.

## 6. Revisión pendiente

- [x] 6.1 Extraer fases, extracción por SSE, guardado y descarte de `app/(app)/recipes/pending/[id]/pending-review.tsx` a `hooks/pending/use-pending-review.ts` con tipos en `types/pending-review.ts`, conservando los códigos de error actuales y sin cambiar tamaños, colores ni espaciados; verificar con las pruebas de pending y `npx playwright test tests/e2e/markdown-import.spec.ts`.
- [x] 6.2 Dividir la presentación de revisión pendiente en subcomponentes (cabecera, progreso, revisión, portada y acciones) sin cambiar el flujo visible ni los estilos; verificar con `npx playwright test tests/e2e/ingestion.spec.ts`.
- [x] 6.3 Añadir pruebas del hook de revisión pendiente para extraer, guardar, descartar, error y estado sin clave; verificar con `npx vitest run tests/unit/hooks/use-pending-review.test.tsx`.

## 7. Responsive

- [x] 7.1 Auditar las rutas de biblioteca, recetario, detalle de receta, captura, revisión pendiente, despensa, ajustes, glosario, acceso y Service Mode a 375, 768 y 1280 px y anotar los problemas reales en `docs/responsive.md` junto con los breakpoints y las reglas de reflow, sin proponer rediseños; verificar que el documento coincide con los arreglos de las tareas siguientes.
- [x] 7.2 Corregir desbordamientos, solapes y textos recortados en el armazón, biblioteca, recetario y glosario, usando `min-w-0`, `break-words`, `max-w-prose` y container queries donde corresponda y conservando tokens, tamaños, colores y jerarquía; verificar a 375 y 768 px con capturas y con la comprobación de `scrollWidth`.
- [x] 7.3 Corregir el detalle de receta, la captura, el progreso y la revisión pendiente en los tres anchos, incluyendo títulos largos, etiquetas y bloques de ingredientes, sin cambiar la jerarquía visual existente; verificar con `npx playwright test tests/e2e/capture-experience.spec.ts tests/e2e/recipe-screen.spec.ts`.
- [x] 7.4 Corregir despensa, ajustes y Service Mode en los tres anchos, incluyendo listas densas, temporizadores y controles táctiles de al menos 44 px, conservando la apariencia actual; verificar con `npx playwright test tests/e2e/pantry.spec.ts tests/e2e/settings.spec.ts tests/e2e/cooking.spec.ts`.
- [x] 7.5 Crear `tests/e2e/responsive.spec.ts` que recorra las rutas principales a 375, 768 y 1280 px y compruebe ausencia de scroll horizontal y visibilidad de la acción principal; verificar con `npx playwright test tests/e2e/responsive.spec.ts`.
- [x] 7.6 Ampliar `tests/e2e/accessibility.spec.ts` para ejecutar axe a 375 y 1280 px en las vistas con cambios de layout; verificar con `npx playwright test tests/e2e/accessibility.spec.ts`.

## 8. Verificación de integración

- [x] 8.1 Ejecutar `npm run lint`, `npm run typecheck`, `npm run test` y `npm run build`; verificar que todo pasa, que no se añaden dependencias ni migraciones y que el número de pruebas no baja de 706.
- [x] 8.2 Ejecutar la suite e2e dirigida de captura, accesibilidad, maridaje, cocina, ingesta, recetario y responsive; verificar que todas pasan y que no hay regresiones de teclado.
- [x] 8.3 Crear `tests/e2e/visual-freeze.spec.ts` que compare `font-size`, `line-height`, `color` y `font-family` de los elementos clave de las cinco vistas refactorizadas con la línea base y falle ante cualquier diferencia; verificar con `npx playwright test tests/e2e/visual-freeze.spec.ts`.

## Workflow follow-up

- Archivar el cambio después de la revisión de contenido y la verificación completa.
