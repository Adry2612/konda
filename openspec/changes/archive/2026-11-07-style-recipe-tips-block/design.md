# Design

## Context

Hoy el bloque de consejos está duplicado en `components/capture/recipe-review.tsx` y en `app/(app)/recipes/[id]/page.tsx`. Ambos usan el mismo encabezado monoespaciado, una lista con una línea fina y el color de tinta normal. La app ya tiene un tema oscuro, un acento carmesí (`accent`), una variante clara para texto (`accent-ink`) y una variante profunda (`accent-deep`). Las etiquetas de personaje de los modos de chef ya usan la familia monoespaciada en mayúsculas con tracking.

El contenido sigue siendo el mismo: `tips: string[]`; si la lista está vacía, el bloque no existe. La revisión y el detalle solo cambian la presentación.

## Goals / Non-Goals

**Goals:**

- Un único componente de consejos compartido por revisión y detalle.
- Bloque sólido con el carmesí claro de las letras (`accent-ink`) y texto en carmesí profundo (`accent-deep`) con contraste AA.
- Etiqueta «Consejos»/«Tips» dentro del bloque, recortada sobre el borde superior con el fondo de la página y con la monoespaciada de las etiquetas de chef.
- Mantener la legibilidad de la etiqueta dentro del recorte y de las anotaciones del glosario en el bloque.
- Conservar el comportamiento responsive a 375 px y la semántica de encabezado.

**Non-Goals:**

- Añadir una fuente nueva o recuperar la caligráfica de tinta.
- Cambiar el contenido, la generación o la persistencia de los consejos.
- Rediseñar otras secciones, el tema global o el resto de la jerarquía tipográfica.
- Añadir animación, imágenes de fondo, texturas o degradados.

## Decisions

### 1. Componente presentacional compartido

Se crea un componente de consejos que recibe `tips` y `label` ya traducido, y devuelve `null` cuando la lista está vacía. La revisión pasa `tRecipe("tips")`; el detalle pasa `t("tips")`. El componente usa `AnnotatedText` con el tono `deep` para no perder las anotaciones del glosario.

- **Por qué**: elimina la duplicación actual y garantiza que la revisión y el detalle no se separen con el tiempo.
- **Alternativas descartadas**: mantener dos bloques (deuda inmediata); usar `useTranslations` dentro del componente (lo obliga a cliente y duplica el contexto de i18n en el detalle).

### 2. Bloque carmesí claro con texto carmesí profundo

El fondo es `bg-accent-ink` (`#F58A93`), el mismo carmesí claro que ya usan los números de paso y las etiquetas de chef. Los consejos usan `text-accent-deep` (`#6B121C`) y la línea de cada consejo `bg-accent-deep/40`.

- **Por qué**: la persona quería el bloque en el carmesí de las letras, no en el carmesí brillante de marca. El texto en `accent-deep` mantiene la familia cromática, evita el negro y alcanza ~5.8:1 sobre `accent-ink`, suficiente para AA en texto normal.
- **Alternativas descartadas**: `accent` con `on-accent` (el negro que no gustaba); `accent` con texto claro (no alcanza AA a tamaño de consejo); `accent-ink` con blanco (contraste insuficiente); `accent-deep` con `accent-ink` (era la revisión anterior y el bloque quedaba demasiado oscuro).

### 3. Etiqueta con la monoespaciada de los chefs y recorte de fondo

La etiqueta es un `h2` absoluto con `top-0`, `left-5`/`sm:left-7`, `whitespace-nowrap`, `font-mono`, `uppercase` y `tracking-[0.14em]`, como las etiquetas de personaje de los chefs. Lleva `bg-canvas`, `px-2 py-1` y `rounded-b-sm`, un recorte ceñido al texto que entra en el bloque y deja la palabra dentro, sobre negro. El bloque interior lleva `rounded-card`, `bg-accent-ink`, `px-5 pb-6 pt-10` (móvil) y `sm:px-7`.

- **Por qué**: al quedar dentro del bloque, la etiqueta necesita un recorte de fondo que la separe del carmesí y mantenga el efecto de hueco sin que la palabra cruce el borde. Se mantiene ceñido al texto para no agrandar la muesca. La monoespaciada mayúscula ya identifica a los personajes de chef, así que no hace falta introducir otra familia.
- **Alternativas descartadas**: etiqueta medio fuera con recorte ajustado (la palabra quedaba a caballo del borde); etiqueta oscura sin recorte (se perdía sobre el carmesí); etiqueta clara sin recorte (invisible sobre el bloque claro); una fuente caligráfica nueva (la persona prefiere la de los chefs).

### 4. Glosario legible sobre el bloque claro

`AnnotatedText` acepta un tono `deep` que cambia el subrayado de pincel a `--color-accent-deep` y el anillo de foco a `ring-accent-deep` con `ring-offset-accent-ink`. El subrayado por defecto sigue usando el carmesí. El bloque de consejos pasa ese tono.

- **Por qué**: el subrayado carmesí brillante se perdería sobre `accent-ink` y el anillo de foco con offset de canvas quedaría fuera de lugar. Así las anotaciones siguen siendo visibles y accesibles.
- **Alternativas descartadas**: quitar `AnnotatedText` de los consejos (regresión funcional); dejar el subrayado por defecto (invisible); reutilizar el tono anterior pensado para fondos oscuros (foco y subrayado con contraste insuficiente).

### 5. Sin movimiento añadido

El bloque no añade animación de entrada propia; hereda el tratamiento sobrio del resto de la vista y respeta la preferencia de movimiento reducido.

- **Por qué**: la firma visual ya es suficientemente fuerte con el color y la etiqueta; animarla distraería del contenido.
- **Alternativas descartadas**: animar la etiqueta al aparecer (ruido y deuda de accesibilidad).

## Risks / Trade-offs

- **La etiqueta se pierde dentro del carmesí** → el recorte `bg-canvas` la mantiene sobre un hueco oscuro dentro del bloque; se verifica a 375 y 1280 px y con axe.
- **El contraste `accent-deep` sobre `accent-ink` está cerca del límite AA** → la pareja se añade a `tests/unit/contrast.test.ts` y se verifica con axe; si el tema cambia, la prueba lo detecta.
- **El bloque claro ocupa una superficie grande y compite con el resto** → es una excepción limitada a los consejos, declarada en la spec; el resto de secciones mantiene el tema oscuro.
- **El recorte de la etiqueta puede parecer una pestaña o una muesca** → se revisa visualmente a 375 y 1280 px; si no encaja, se ajusta el padding o el radio sin cambiar el contrato.
- **Las anotaciones del glosario pierden visibilidad** → el tono `deep` cambia subrayado y foco; se cubre con una prueba de la revisión con términos.

## Migration Plan

1. Añadir el token `accent-deep` y el tono `deep` del glosario.
2. Crear el componente compartido y sustituir los dos bloques duplicados.
3. Añadir pruebas unitarias y e2e de responsive, contraste y orden respecto a pasos y maridaje.
4. No hay migración de datos ni cambios de esquema. La reversión es quitar el componente y restaurar los bloques anteriores.

## Open Questions

Ninguna. La etiqueta queda dentro del bloque sobre un recorte ceñido a las letras, alineada al inicio y en mayúsculas monoespaciadas; queda solo la revisión visual final a 375 y 1280 px.
