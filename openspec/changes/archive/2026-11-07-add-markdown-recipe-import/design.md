# Design

## Context

La captura actual (`app/(app)/recipes/new/capture-flow.tsx`) resuelve un texto o una URL en el acto y guarda en el mismo flujo; no tiene ningún punto de persistencia intermedio. La extracción (`lib/ai/handler.ts`) ya admite varias recetas por texto y devuelve un borrador validado que la revisión puede editar. Las portadas viven en el bucket `recipe-covers` con rutas `<user-id>/<recipe-id>.<ext>` y ya existen descarga segura (`downloadCoverImage`), límite de 2 MB y soporte de JPEG/PNG. La comanda que hay que tocar procede de `redesign-capture-experience`, que está completo pero aún sin archivar.

Ver `proposal.md` para la motivación y `specs/` para el contrato de comportamiento.

## Goals / Non-Goals

**Goals:**

- Separar «importar» de «extraer»: el archivo puede encolarse sin clave de IA y revisarse después.
- Reutilizar el pipeline de extracción y la pantalla de revisión, sin duplicar la lógica de borradores.
- Reutilizar el almacenamiento y las defensas existentes para las imágenes de portada.
- Mantener la importación idempotente y acotada para que un recetario grande no bloquee ni infle la cola.

**Non-Goals:**

- Procesar carpetas, ZIP, PDF, EPUB ni imágenes sueltas.
- Extraer todas las recetas de un archivo en una sola llamada o con un botón de «procesar todo».
- Editar recetas ya guardadas o convertir la cola en un editor de recetarios.
- Cambiar el modelo de datos de las recetas existentes más allá de añadir consejos.

## Decisions

### 1. Parser determinista en el servidor y extracción inmediata como texto

El archivo se divide con un parser propio en `lib/markdown/`; cada bloque se guarda como pendiente con su cuerpo original y, acto seguido, se envía el texto de los bloques nuevos a la misma extracción que un texto pegado. La revisión se abre en el acto, igual que al pegar texto.

- **Por qué**: para la persona, un archivo markdown y el texto que contiene son la misma entrada; obligarla a abrir cada pendiente para extraer añade un paso que no aporta nada. La cola se crea antes de extraer para que una revisión larga se pueda retomar sin perder recetas.
- **Alternativas descartadas**: extracción perezosa solo al abrir cada pendiente (el flujo se siente distinto al de pegar texto); una única llamada a la IA con el archivo completo sin separar bloques (mezcla imágenes y falla entera si una parte no cumple el esquema).

La extracción se sigue haciendo por la ruta SSE existente, con el mismo `ExtractInput` de texto y la misma cola de revisión. Al abrir una pendiente que no se llegó a extraer, se vuelve a usar ese mismo pipeline.

### 2. Tabla `pending_recipes` con cuerpo crudo, no con borradores completos

Una fila por receta importada: `user_id`, `source_name`, `title_guess`, `body`, `cover_path`, `content_hash`, `status`, `recipe_id` y timestamps. `status` es `pending`, `saved` o `discarded`; solo las `pending` se listan.

- **Por qué**: el cuerpo crudo es la fuente de verdad para reintentar la extracción y permite evolucionar el esquema de borrador sin migrar la cola.
- **Alternativas descartadas**: JSON del borrador en la cola (se queda obsoleto con cada cambio de esquema); `localStorage` (no cumple la persistencia entre dispositivos elegida).

### 3. Frontmatter con subconjunto YAML propio

Se admite un subconjunto estricto: pares `clave: valor`, cadenas entre comillas y listas simples. Solo se interpretan `title`, `cover` e `image`; el resto se conserva en el cuerpo sin romper la importación.

- **Por qué**: evita añadir una dependencia de YAML y mantiene el parser predecible y testeable con casos concretos.
- **Alternativas descartadas**: añadir `yaml` (dependencia nueva para tres campos); ignorar el frontmatter (perdería el título y la portada declarados).

### 4. Imágenes: copiar al almacenamiento, nunca hotlink ni base64 en la base de datos

Las URL públicas (`https` o `http` antiguo) se descargan con `downloadCoverImage` (host público, sin credenciales, JPEG/PNG/WebP/AVIF/GIF, 2 MB, redirecciones acotadas). El tipo se reconoce también por los primeros bytes para tolerar servidores que devuelven `application/octet-stream` o una extensión engañosa. Las data URI se decodifican con los mismos límites. La imagen se busca en `cover`, `image` o alias habituales del frontmatter y, si no hay, en la primera imagen markdown, HTML o por referencia; una imagen suelta antes del primer encabezado cubre la primera receta. Se guarda en `recipe-covers/<user-id>/pending/<pending-id>.<ext>` y, al guardar la receta, se mueve a `<user-id>/<recipe-id>.<ext>`; si mover no está disponible, se copia.

- **Por qué**: reutiliza las defensas SSRF y de tamaño existentes, y evita depender de que el host remoto siga disponible.
- **Alternativas descartadas**: guardar la URL remota como portada (imagen rota si el host cambia); guardar base64 en la fila (tamaño y rendimiento); limitarse a JPEG/PNG (la mayoría de recetarios actuales sirven WebP).

### 5. Huella de contenido y tope por archivo

`content_hash` es SHA-256 del cuerpo normalizado (espacios colapsados, sin frontmatter) y del título normalizado; hay un índice único `(user_id, content_hash)`. Un archivo puede aportar como máximo 50 recetas; el resto se informa como omitido. Al reimportar, la fila pendiente se reutiliza; una descartada vuelve a la cola; una guardada sin portada se repara directamente sobre la receta para no duplicarla.

- **Por qué**: reimportar el mismo recetario no duplica la cola y un archivo enorme no genera cientos de pendientes de golpe.
- **Alternativas descartadas**: deduplicar solo por título (dos recetas distintas pueden compartirlo); sin tope (abuso y listados inmanejables).

### 6. Revisión compartida entre captura y pendientes

Se extrae de `capture-flow.tsx` un componente de revisión reutilizable (`components/capture/recipe-review.tsx`) que recibe el borrador, el índice, las acciones y la portada. La captura y la revisión de una pendiente lo montan con sus propias acciones de guardado. Cuando la revisión viene de una importación, cada borrador se asocia a su pendiente por título normalizado y, si no hay coincidencia, por orden; guardar o descartar marca esa pendiente.

- **Por qué**: evita dos pantallas de revisión que se desincronicen, mantiene intactos los estados de duplicado, error y guardado, y permite retomar la cola sin duplicar filas.
- **Alternativas descartadas**: duplicar la revisión en `/recipes/pending/[id]` (deuda inmediata); reutilizar `CaptureFlow` entero con un modo (mezcla demasiados estados y hace más frágil el flujo existente).

### 7. Guardado de una pendiente con su portada en la misma acción

`saveRecipeDraft` acepta un `pendingId` opcional. Tras crear la receta, mueve la portada pendiente a la ruta de la receta y actualiza `cover_path`; si mover falla, intenta copiarla descargando y volviendo a subir el objeto. Solo si tampoco se puede copiar, la receta se guarda sin portada y se devuelve el aviso ya existente. Después marca la pendiente como `saved` con su `recipe_id`.

- **Por qué**: mantiene una sola operación de guardado y permite reintentar sin perder el borrador editado.
- **Alternativas descartadas**: mover la imagen antes de crear la receta (deja huérfanos si el guardado falla); dos acciones del cliente (puede quedar la receta sin portada y la pendiente a medias).

### 8. Consejos como campo opcional del esquema de extracción

Se añade `tips: string[]` (0-5, 240 caracteres por consejo) al borrador y al prompt. En el esquema que consume la IA el campo es opcional y se normaliza a `[]` si falta o no es válido; la persistencia usa `recipes.tips text[] not null default '{}'` y `create_recipe` la guarda. El detalle y la revisión omiten el bloque si está vacío.

- **Por qué**: un fallo o una omisión de los consejos no puede invalidar una receta completa.
- **Alternativas descartadas**: exigir consejos en el esquema (rompe la extracción si el modelo no los devuelve); generarlos en una segunda llamada (más coste y latencia sin garantía de mejora).

### 9. Selector propio para todos los `select`

Se crea `components/ui/select.tsx`: un wrapper con `appearance-none`, `pr-10`, icono Phosphor `CaretDown` posicionado a la derecha (`pointer-events-none`) y anillo de foco en `:focus-within`. Se sustituyen los cinco selectores actuales (cuatro de `library-filters` y uno de `pairings`).

- **Por qué**: el problema es de reserva de espacio y de coherencia visual; un componente único evita que vuelva a aparecer en el siguiente selector.
- **Alternativas descartadas**: añadir `pr-9` a cada clase (fácil de olvidar y deja el indicador nativo, que varía por navegador); chevron con imagen de fondo (no hereda el color del tema ni el estado de foco).

## Risks / Trade-offs

- **Formato markdown ambiguo** → se documenta el subconjunto admitido, se muestra el recuento tras importar y el cuerpo original se conserva para reintentar; el parser tiene pruebas con encabezados, separadores, frontmatter y bloques sin título.
- **Imágenes externas maliciosas o caídas** → se reutilizan `publicHttpsUrl` y `downloadCoverImage`; cualquier fallo deja la pendiente sin portada y no bloquea la importación.
- **Crecimiento de la cola y del almacenamiento** → tope de 50 recetas por archivo, índice único por huella y borrado de la portada pendiente al descartar; las pendientes guardadas o descartadas no se listan.
- **Coste de IA por receta** → no hay procesamiento masivo: cada pendiente se extrae solo cuando se abre; el usuario decide qué revisar.
- **Refactor de la revisión** → el componente compartido se cubre con las pruebas actuales de `capture-flow` y una prueba nueva de la revisión desde pendientes.
- **Consejos inventados** → el prompt limita el contenido a técnica, conservación y servicio, y prohíbe inventar ingredientes, cantidades, tiempos o temperaturas; el campo es opcional y se muestra como recomendación, no como paso.
- **Regresión visual en los selectores** → prueba e2e a 375 y 1280 px con opciones largas y foco por teclado.

## Migration Plan

1. Migración aditiva: `recipes.tips text[] not null default '{}'`, `pending_recipes` con RLS por `user_id`, índice único `(user_id, content_hash)`, índice de listado y trigger de `updated_at`. Reemplazar `create_recipe` para guardar `tips` sin cambiar sus demás parámetros.
2. Desplegar la aplicación con lectura tolerante: las recetas sin `tips` se tratan como lista vacía.
3. Rollback: desplegar la versión anterior (ignora `tips` y la tabla nueva) y, si hace falta, eliminar `pending_recipes`; las recetas guardadas conservan sus consejos aunque la interfaz antigua no los muestre.
4. Antes de archivar este cambio, archivar `redesign-capture-experience` para que la spec de captura y la comanda queden en el orden correcto.

## Open Questions

Ninguna pendiente que cambie el alcance o el contrato: el formato, la persistencia, las imágenes y los consejos quedan decididos en este documento y en las specs.
