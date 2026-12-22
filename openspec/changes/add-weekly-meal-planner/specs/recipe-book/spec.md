# Spec Delta

## MODIFIED Requirements

### Requirement: Exploración por tipo de plato

La aplicación SHALL ofrecer una página de recetario con todas las recetas guardadas agrupadas por categoría de plato, en el orden fijo de categorías y omitiendo las categorías sin recetas. Cada sección SHALL indicar cuántas recetas contiene y el conjunto SHALL respetar los filtros activos.

#### Scenario: Recetario con recetas

- **WHEN** una persona abre el recetario sin filtros
- **THEN** ve una sección por cada categoría que tenga recetas, en el orden fijo
- **AND** cada sección muestra su nombre, su recuento y las tarjetas de sus recetas

#### Scenario: Categoría vacía

- **WHEN** una categoría no tiene recetas
- **THEN** su sección no aparece y no se muestra un encabezado vacío

#### Scenario: Recetario filtrado

- **WHEN** una persona aplica una categoría o un tipo de comida en el recetario
- **THEN** solo aparecen las secciones y tarjetas que cumplen los filtros
- **AND** los recuentos de cada sección corresponden a lo que se muestra

#### Scenario: Recetario vacío

- **WHEN** la persona no tiene ninguna receta, o los filtros activos no dejan resultados
- **THEN** el recetario muestra un estado vacío que explica el caso y enlaza a añadir una receta

### Requirement: Índice navegable de categorías

El recetario SHALL incluir un índice con las categorías presentes tras aplicar los filtros que permita saltar a cada sección, con navegación por teclado y sin desbordar en pantallas pequeñas.

#### Scenario: Salto a una categoría

- **WHEN** una persona activa una categoría del índice
- **THEN** la vista se desplaza a la sección correspondiente y el foco sigue siendo visible

#### Scenario: Índice en móvil

- **WHEN** el recetario se abre en el ancho de un móvil
- **THEN** el índice sigue siendo utilizable sin desbordamiento horizontal

#### Scenario: Cambio de categoría activa

- **WHEN** la persona se desplaza entre secciones
- **THEN** el índice refleja la sección visible sin tapar el contenido

#### Scenario: Índice con filtros activos

- **WHEN** los filtros reducen las categorías con resultados
- **THEN** el índice solo muestra esas categorías y ninguna vacía

### Requirement: Tarjetas reutilizadas

Las tarjetas del recetario SHALL mostrar la misma información que las de Inicio y el plan —miniatura del vídeo cuando exista, título, tiempo, dificultad y etiquetas— y SHALL abrir el detalle de la receta.

#### Scenario: Abrir una receta desde el recetario

- **WHEN** una persona selecciona una tarjeta del recetario
- **THEN** se abre el detalle de esa receta

#### Scenario: Receta sin vídeo

- **WHEN** una receta no tiene vídeo de origen
- **THEN** su tarjeta se muestra sin miniatura y sin un hueco reservado

## ADDED Requirements

### Requirement: Menú visual de filtros del recetario

El recetario SHALL ofrecer un menú de filtros accesible con una portada por categoría de plato, un selector de tiempo de comida, tipo de plato, tiempo máximo y búsqueda por texto. Los filtros SHALL combinarse entre sí, reflejarse en la URL, mostrar cuáles están activos y poder limpiarse. Las portadas SHALL tener texto alternativo y una reserva cuando falten. El menú MUST NOT desbordar horizontalmente a 375 px ni introducir tokens visuales nuevos.

#### Scenario: Abrir el menú de filtros

- **WHEN** una persona abre el recetario
- **THEN** puede abrir un menú con las portadas de las categorías y los filtros disponibles
- **AND** el menú indica la categoría y los filtros activos

#### Scenario: Elegir una categoría visual

- **WHEN** una persona selecciona la portada de una categoría
- **THEN** el recetario muestra solo las recetas de esa categoría
- **AND** la portada seleccionada se distingue del resto

#### Scenario: Combinar filtros

- **WHEN** una persona combina una categoría con un tiempo de comida y un tiempo máximo
- **THEN** el recetario muestra solo las recetas que cumplen todos los criterios

#### Scenario: Filtros activos y limpieza

- **WHEN** una persona revisa los filtros aplicados
- **THEN** ve cada filtro activo y puede quitarlo por separado o limpiarlos todos
- **AND** el recetario vuelve al orden por defecto al limpiar

#### Scenario: Persistencia en la URL

- **WHEN** una persona recarga o comparte la vista filtrada del recetario
- **THEN** el menú y el listado conservan los mismos filtros

#### Scenario: Categoría sin portada

- **WHEN** falta la imagen de una categoría
- **THEN** la tarjeta mantiene su nombre y una reserva visual legible
- **AND** la categoría sigue siendo seleccionable

#### Scenario: Teclado y pantalla pequeña

- **WHEN** una persona recorre el menú con el teclado o lo abre a 375 px
- **THEN** el foco es visible, Escape cierra el menú y las portadas se alcanzan con Tab
- **AND** no hay solapamientos ni scroll horizontal
