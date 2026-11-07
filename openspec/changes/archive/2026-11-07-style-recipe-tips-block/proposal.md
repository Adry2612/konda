# Proposal

## Why

Los consejos de receta son un contenido diferencial, pero hoy se presentan como una sección más: etiqueta monoespaciada, mismo fondo y mismo lenguaje visual que los pasos. Pasan desapercibidos y no se leen como un consejo de cocina. Un bloque carmesí con una voz caligráfica de tinta china convertiría los consejos en una firma visual reconocible sin cambiar su contenido ni el flujo de revisión.

## What Changes

- Crear un bloque de consejos reutilizable para la revisión y el detalle de la receta, con fondo en el carmesí claro que ya usan las letras de acento y texto en carmesí profundo de alto contraste.
- Colocar la etiqueta «Consejos» / «Tips» dentro del bloque, recortada sobre el borde superior, con la misma familia monoespaciada de las etiquetas de chef y un recorte del fondo de la página que la mantenga legible.
- Reutilizar la familia monoespaciada existente, sin añadir fuentes ni pesos nuevos.
- Declarar el bloque como **excepción deliberada** a la regla de `interface-foundation` que reserva el carmesí para fondos de secciones completas.
- Mantener el comportamiento actual: el bloque solo aparece si hay consejos, en la revisión va bajo los pasos y en el detalle antes del maridaje, y no altera la numeración de los pasos.
- Garantizar legibilidad y responsive: la etiqueta no se recorta a 375 px, el contraste cumple AA y el bloque no introduce movimiento adicional.

## Capabilities

### New Capabilities

Ninguna.

### Modified Capabilities

- `interface-foundation`: se amplía el uso del acento carmesí y la jerarquía tipográfica para admitir el bloque de consejos como excepción, y se añade el contrato visual del bloque.

## Impact

- `components/capture/recipe-review.tsx` y `app/(app)/recipes/[id]/page.tsx`: dejan de duplicar el bloque y usan el componente compartido.
- Nuevo componente de consejos en `components/recipe/`.
- `app/globals.css`: token del carmesí profundo y tono del glosario.
- `components/glossary/annotated-text.tsx`: tono `deep` para el subrayado y el foco sobre el bloque claro.
- Pruebas unitarias del componente, de la revisión y del detalle; prueba e2e de responsive y accesibilidad.
- No cambia la base de datos, la extracción de recetas, el guardado ni los textos de los consejos.
