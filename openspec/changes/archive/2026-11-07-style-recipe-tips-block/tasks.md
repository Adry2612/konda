# Tasks

## 1. Color y etiqueta

- [x] 1.1 Añadir el token `--color-accent-deep` y el tono `deep` de `AnnotatedText` (subrayado en `accent-deep`, foco `ring-accent-deep` con offset `accent-ink`); verificar con `tests/unit/contrast.test.ts` y `tests/unit/components/annotated-text.test.tsx`.
- [x] 1.2 Crear `components/recipe/recipe-tips.tsx` con fondo `bg-accent-ink`, texto `text-accent-deep`, etiqueta `font-mono uppercase` con recorte `bg-canvas` dentro del bloque y retorno `null` sin consejos; verificar con `tests/unit/components/recipe-tips.test.tsx`.
- [x] 1.3 Pasar el tono `deep` a cada consejo y comprobar que los términos del glosario siguen siendo botones accesibles con subrayado y foco visibles.

## 2. Integración en revisión y detalle

- [x] 2.1 Sustituir el bloque de consejos de `components/capture/recipe-review.tsx` por `RecipeTips`, pasando `tRecipe("tips")`; verificar con `tests/unit/components/pending-review.test.tsx`.
- [x] 2.2 Sustituir el bloque de consejos de `app/(app)/recipes/[id]/page.tsx` por `RecipeTips`, pasando `t("tips")`; verificar con `tests/unit/components/recipe-detail.test.tsx` que siguen después de los pasos y no aparecen sin consejos.
- [x] 2.3 Comprobar en la revisión compartida que el encabezado de consejos usa la monoespaciada y que la lista queda después de los pasos.

## 3. Accesibilidad y responsive

- [x] 3.1 Ampliar `tests/e2e/tips-block.spec.ts`: a 375 y 1280 px comprobar que la etiqueta es un `h2` monoespaciado con recorte `canvas`, que su caja queda dentro del bloque, que el bloque es `accent-ink`, que el texto es `accent-deep` y que no hay desbordamiento horizontal.
- [x] 3.2 Ampliar `tests/e2e/accessibility.spec.ts` para auditar la revisión y el detalle con el bloque carmesí, incluidos los términos del glosario; verificar cero violaciones graves o críticas.
- [x] 3.3 Documentar en `docs/accessibility.md` el bloque de consejos (fondo `accent-ink`, texto `accent-deep`, etiqueta monoespaciada sobre `canvas`, contraste AA, sin recortes a 375 px y sin movimiento añadido).

## 4. Verificación final

- [x] 4.1 Ejecutar `npm run lint`, `npm run typecheck`, `npm run test` y `npm run build`; verificar que todo pasa sin cambiar la extracción, el guardado ni el contenido de los consejos.
- [x] 4.2 Ejecutar las e2e de consejos, accesibilidad e importación markdown; verificar que pasan. Si la suite completa agota el límite de invitados de Supabase, registrar el 429 y dejar la comprobación completa como follow-up.

## Workflow follow-up

- Revisar visualmente el bloque a 375 y 1280 px antes de archivar.
- Al archivar `add-markdown-recipe-import`, comprobar que la frase «mismo lenguaje visual que el resto de secciones» de `recipe-tips` no contradice la excepción carmesí de `interface-foundation`; si hace falta, sincronizar la spec de `recipe-tips`.
- Archivar este cambio después de la revisión y verificar que las specs `interface-foundation` y `recipe-tips` quedan coherentes.
