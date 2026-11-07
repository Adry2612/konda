# Proposal

## Why

Hoy la captura solo admite una URL o un texto pegado que se extrae y revisa en el acto; quien tiene un recetario en markdown debe repetir el proceso receta a receta y no puede dejar el trabajo a medias. Además, las imágenes de esas recetas no tienen un recorrido claro hacia la portada, el detalle nunca muestra una portada cuando no hay vídeo y los controles de selección de la biblioteca y los maridajes dejan que el texto se solape con el indicador nativo.

## What Changes

- **Importación de markdown dentro del modo texto**: añadir en la misma comanda de captura, sin sacarlo a otra sección, un botón para seleccionar archivos `.md` o `.markdown`. El archivo se lee en el cliente y se procesa con la misma extracción que un texto pegado: al elegirlo se abre la revisión. La cola de pendientes queda como red de seguridad para retomar una revisión larga.
- **Varias recetas por archivo**: dividir el archivo en bloques de receta con encabezados `#`/`##`, frontmatter YAML opcional y separadores `---` tolerados. Cada bloque se convierte en una receta pendiente independiente.
- **Imágenes como portada**: aceptar imágenes referenciadas con URL `https` o como data URI (`data:image/...;base64,...`) en el frontmatter o en el primer `![...]` del bloque. La imagen se descarga o decodifica, se valida y se guarda en el bucket de portadas; pasa a ser la portada de la receta y ocupa el espacio del vídeo en el detalle.
- **Lista de pendientes persistente**: nueva página `/recipes/pending` con las recetas importadas de una cuenta, su miniatura, el archivo de origen y la fecha. Desde la captura se enlaza a la lista y se indica cuántas hay. Cada pendiente se puede revisar, guardar o descartar cuando la persona quiera, aunque haya cerrado la sesión.
- **Consejos de elaboración**: la extracción genera entre tres y cinco consejos útiles por receta, se guardan con ella y se muestran en un bloque propio bajo los pasos, tanto en la revisión como en el detalle. Si la generación falla, la receta se guarda sin consejos.
- **Controles de selección sin solapamiento**: reservar espacio a la derecha y usar un indicador propio en todos los `select` de la biblioteca y del bloque de maridajes, para que el texto y el chevron nunca se pisen a 375 px ni a 1280 px.
- **Fuera de alcance**: subir carpetas completas o archivos de imagen sueltos, importar desde ZIP/PDF/EPUB, editar recetas ya guardadas, cambiar el motor de extracción, rediseñar la comanda o la revisión, y tocar los maridajes o la despensa más allá del arreglo visual del selector.

## Capabilities

### New Capabilities

- `markdown-import`: qué archivos markdown se aceptan, cómo se dividen en recetas, cómo se interpretan frontmatter e imágenes y cómo se encolan sin perder la entrada si algo falla.
- `pending-recipes`: la cola persistente por cuenta, sus estados, su listado, y el recorrido para revisar, guardar o descartar cada receta pendiente más tarde.
- `recipe-tips`: la generación, el guardado y la presentación de consejos de elaboración bajo los pasos, incluido su comportamiento cuando no hay IA disponible.

### Modified Capabilities

- `recipe-library`: el detalle muestra la portada de una receta en el espacio reservado al vídeo cuando no hay vídeo, y mantiene la composición de una sola columna cuando tampoco hay portada.
- `interface-foundation`: los controles de selección reservan espacio para su indicador y no permiten que el texto se solape con él en ningún ancho soportado.

## Impact

- **Nuevo**: `lib/markdown/` (parser de bloques, frontmatter e imágenes), `components/capture/markdown-import.tsx`, `app/(app)/recipes/pending/` (página, revisión y acciones), `components/pending/`, `components/ui/select.tsx`, `lib/recipes/tips.ts` y una migración con `public.pending_recipes` y `recipes.tips`.
- **Modificado**: `components/capture/source-ticket.tsx` y `capture-flow.tsx` (selector de archivos y enlace a pendientes), `lib/schemas/recipe.ts` y el prompt de `lib/ai/gemini.ts` (consejos e imagen), `app/(app)/recipes/new/actions.ts` (guardado con portada de pendiente), `lib/recipes/queries.ts`, `app/(app)/recipes/[id]/page.tsx`, `components/recipe/recipe-screen.tsx`, `components/library/library-filters.tsx`, `components/pairings/pairing-block.tsx`, `messages/es.json` y `messages/en.json`.
- **Pruebas**: unitarias del parser, de la validación de imágenes, de la cola y de los consejos; e2e de importación con varias recetas, revisión posterior, portada en el detalle y ausencia de solapamiento de los select a 375 y 1280 px.
- **Sin dependencias nuevas**: se reutilizan `recipe-covers`, `downloadCoverImage` y el pipeline de extracción existente.
- **Dependencia de secuencia**: este cambio modifica la comanda introducida por `redesign-capture-experience`; ese cambio debe archivarse antes de archivar este para que las specs de captura queden en orden.
