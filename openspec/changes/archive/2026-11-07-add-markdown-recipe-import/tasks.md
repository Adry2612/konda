# Tasks

## 1. Esquema y persistencia

- [x] 1.1 Crear una migración aditiva con `recipes.tips text[] not null default '{}'`, la tabla `pending_recipes` (`user_id`, `source_name`, `title_guess`, `body`, `cover_path`, `content_hash`, `status`, `recipe_id`, timestamps), el índice único `(user_id, content_hash)`, el índice de listado y el trigger de `updated_at`; verificar que la migración se puede aplicar dos veces sin error y que las columnas e índices existen.
- [x] 1.2 Añadir las políticas RLS de `pending_recipes` para que cada cuenta solo lea, inserte, actualice y borre sus filas; verificar con dos identidades distintas que una no ve las pendientes de la otra.
- [x] 1.3 Reemplazar `create_recipe` para guardar `tips` sin alterar el resto de campos; verificar con una inserción de prueba que la receta y sus consejos quedan persistidos.
- [x] 1.4 Ampliar `tests/unit/save-recipe.test.ts` para cubrir el guardado con `tips` vacíos, con consejos y con una pendiente asociada; verificar que las pruebas pasan.

## 2. Parser de markdown e imágenes

- [x] 2.1 Implementar en `lib/markdown/` el parser del subconjunto de frontmatter (`title`, `cover`, `image`, cadenas entre comillas, listas simples) y verificar con pruebas unitarias los valores válidos, las claves desconocidas y el YAML malformado.
- [x] 2.2 Implementar la división en bloques por encabezados `#`/`##`, separadores `---` rodeados de líneas en blanco y frontmatter al inicio del archivo o de cada bloque; verificar con pruebas unitarias de varias recetas, preámbulo sin receta, archivo vacío y tope de 50 bloques.
- [x] 2.3 Implementar la resolución del título (frontmatter, encabezado, primera línea) y la huella `content_hash` con normalización de espacios; verificar que el mismo bloque reimportado produce la misma huella y que dos recetas distintas no colisionan.
- [x] 2.4 Implementar la lectura de imágenes desde URL pública y data URI con el límite de 2 MB, reutilizando las defensas de host público de `downloadCoverImage`; verificar con pruebas unitarias que se aceptan JPEG, PNG, WebP, AVIF y GIF, se reconocen por sus bytes, se admiten URL `https` y `http` públicas y se rechazan hosts privados, SVG, base64 inválido y archivos grandes.
- [x] 2.5 Implementar el guardado de la portada pendiente en `recipe-covers/<user>/pending/` y su borrado al descartar; verificar con pruebas unitarias de almacenamiento simulado que no se guarda una imagen inválida y que el descarte limpia el archivo.

## 3. Importación desde la comanda

- [x] 3.1 Crear la acción de servidor que recibe el archivo, valida nombre, tipo y tamaño, divide los bloques, calcula huellas, evita duplicados, guarda las imágenes y encola las pendientes; verificar con una prueba de integración con Supabase simulado que devuelve cuántas se importaron y cuántas se omitieron.
- [x] 3.2 Añadir el selector de archivos `.md`/`.markdown` dentro del modo texto de `SourceTicket`, con etiqueta accesible, estado de carga y mensajes de error; verificar con una prueba de componente que escribir texto y elegir un archivo no borra el texto.
- [x] 3.3 Mostrar en la comanda el resultado de la importación y el enlace con el contador de pendientes; verificar con una prueba de componente que el contador cambia tras importar y que el enlace apunta a `/recipes/pending`.
- [x] 3.4 Añadir las claves de importación y pendientes en `messages/es.json` y `messages/en.json`; verificar que `tests/unit/i18n.test.ts` sigue pasando con catálogos idénticos.

## 4. Cola y revisión de pendientes

- [x] 4.1 Implementar las consultas de pendientes (listar, contar, obtener por id) y las acciones de guardar y descartar; verificar con pruebas unitarias que solo se listan las `pending` y que una pendiente ajena se comporta como inexistente.
- [x] 4.2 Crear la página `/recipes/pending` con título, listado ordenado por fecha descendente, miniatura, archivo de origen, fecha, estado vacío y enlace a la captura; verificar con una prueba de componente los estados con y sin pendientes.
- [x] 4.3 Extraer la pantalla de revisión de `capture-flow.tsx` a un componente compartido con borrador, posición, portada y acciones; verificar que las pruebas actuales de captura siguen pasando sin cambios de comportamiento.
- [x] 4.4 Implementar la revisión de una pendiente reutilizando la extracción SSE con su cuerpo de texto, progreso, reintento y estado sin clave; verificar con una prueba de componente que un fallo deja la pendiente intacta y que el borrador aparece al completarse.
- [x] 4.5 Guardar una pendiente con su portada y consejos y marcarla como `saved`; verificar con una prueba que la receta aparece en la biblioteca, la pendiente sale de la lista y un fallo de la portada no impide el guardado.
- [x] 4.6 Implementar el descarte con confirmación explícita y limpieza de la portada pendiente; verificar con una prueba que cancelar no cambia nada y confirmar retira la pendiente sin crear receta.
- [x] 4.7 Añadir una prueba de aislamiento entre cuentas sobre las consultas y acciones de pendientes; verificar que una cuenta no puede leer, guardar ni descartar filas de otra.

## 5. Consejos de elaboración

- [x] 5.1 Añadir `tips` al esquema de receta como campo opcional del resultado de la IA y al prompt de extracción, con el límite de cinco consejos breves; verificar con pruebas unitarias que falta `tips` o llega inválido se normaliza a lista vacía sin invalidar la receta.
- [x] 5.2 Persistir `tips` en el guardado y en `create_recipe`; verificar con `tests/unit/save-recipe.test.ts` que se guardan y que las recetas antiguas se leen con lista vacía.
- [x] 5.3 Mostrar el bloque de consejos bajo los pasos en la revisión compartida, con etiqueta propia y sin numerarlos; verificar con una prueba de componente que no aparece cuando la lista está vacía.
- [x] 5.4 Mostrar el bloque de consejos en el detalle bajo los pasos y antes de «Para acompañar»; verificar con `tests/unit/components/recipe-detail.test.tsx` que desaparece sin dejar hueco cuando no hay consejos.

## 6. Portada en el detalle y en el listado

- [x] 6.1 Mostrar la portada de la receta en el espacio reservado al vídeo cuando no hay vídeo, sin controles ni enlace de reproducción; verificar con una prueba de componente del detalle y otra del caso con vídeo.
- [x] 6.2 Mantener la composición de una sola columna cuando la receta no tiene ni vídeo ni portada; verificar con una prueba de componente que no se reserva un hueco vacío.
- [x] 6.3 Cubrir en `tests/unit/components/recipe-card.test.tsx` la tarjeta de una receta importada con portada y otra sin imagen; verificar que la portada se muestra con texto alternativo y que la tarjeta sin imagen sigue siendo legible.

## 7. Controles de selección

- [x] 7.1 Crear `components/ui/select.tsx` con `appearance-none`, reserva derecha, indicador Phosphor decorativo y foco visible; verificar con una prueba de componente que renderiza opciones, conserva `value`, expone el foco y no usa el icono como etiqueta accesible.
- [x] 7.2 Sustituir los cuatro selectores de `library-filters.tsx` y el de `pairing-block.tsx` por el componente compartido; verificar que `tests/unit/components/library-filters.test.tsx` y `tests/unit/components/pairing-block.test.tsx` siguen pasando.
- [x] 7.3 Añadir una prueba e2e a 375 y 1280 px con una opción larga seleccionada; verificar que el texto no invade el indicador, que no hay desbordamiento horizontal y que el foco por teclado es visible.

## 8. Integración y verificación

- [x] 8.1 Añadir una prueba e2e que importe un archivo con dos recetas y una imagen, compruebe la cola, revise y guarde una, y verifique portada y consejos en el detalle.
- [x] 8.2 Añadir una prueba e2e que importe sin clave de IA y verifique que las pendientes se crean igualmente y que la revisión muestra el estado de clave ausente sin perder la cola.
- [x] 8.3 Ejecutar axe sobre la comanda con el selector de archivos, la página de pendientes y la revisión de una pendiente; verificar cero violaciones graves o críticas y registrar el resultado en `docs/accessibility.md`.
- [x] 8.4 Documentar en `docs/markdown-import.md` el formato admitido, los límites, las imágenes y el flujo de pendientes; verificar que el ejemplo documentado se analiza con el parser en una prueba unitaria.
- [x] 8.5 Ejecutar `npm run lint`, `npm run typecheck`, `npm run test`, `npm run build` y `npm run test:e2e`; verificar que todo pasa sin cambios en la extracción de URLs ni en el guardado de recetas existentes.

## 9. Flujo inmediato y narración

- [x] 9.1 Al importar un markdown con clave, iniciar la misma extracción que un texto pegado y abrir la revisión en el acto; verificar con `tests/unit/components/capture-flow.test.tsx` que el cuerpo enviado es el del archivo y que se muestra la revisión.
- [x] 9.2 Asociar cada borrador con su receta pendiente por título normalizado y, si no hay coincidencia, por orden; verificar que guardar usa el `pendingId` correcto y que descartar retira la pendiente.
- [x] 9.3 Conservar la narración parcial cuando varios pasos pierdan números y registrar el motivo cuando se descarte; verificar con `tests/unit/chef-mode-validate.test.ts` que la narración se mantiene.
- [x] 9.4 Recuperar la portada al reimportar una receta ya guardada, descartada o pendiente sin imagen, reconocer imágenes WebP/AVIF/GIF y etiquetas HTML o referencias, usar la imagen previa al primer encabezado y copiar la portada si el almacenamiento no puede moverla; verificar con pruebas unitarias de importación, parser, imágenes y portada pendiente.

## Workflow follow-up

- Archivar primero `redesign-capture-experience` para que la comanda y su spec queden en orden.
- Revisar visualmente la importación, la cola y los selectores a 375 y 1280 px.
- Archivar este cambio y verificar que las specs `markdown-import`, `pending-recipes` y `recipe-tips` se sincronizan y que `recipe-library` e `interface-foundation` conservan sus requisitos previos.
