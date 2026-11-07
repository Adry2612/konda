# recipe-book Specification

## Purpose

Ofrece una vista dedicada a explorar la colección por tipo de plato, separada del feed cronológico de inicio, para encontrar qué cocinar cuando la persona parte de una categoría y no de una receta concreta.

## Requirements

### Requirement: Exploración por tipo de plato

La aplicación SHALL ofrecer una página de recetario que muestre las recetas agrupadas por categoría de plato, en el orden fijo de categorías y omitiendo las categorías sin recetas. Cada sección SHALL indicar cuántas recetas contiene.

#### Scenario: Recetario con recetas

- **WHEN** una persona abre el recetario
- **THEN** ve una sección por cada categoría que tenga recetas, en el orden fijo
- **AND** cada sección muestra su nombre, su recuento y las tarjetas de sus recetas

#### Scenario: Categoría vacía

- **WHEN** una categoría no tiene recetas
- **THEN** su sección no aparece y no se muestra un encabezado vacío

#### Scenario: Recetario vacío

- **WHEN** la persona no tiene ninguna receta
- **THEN** el recetario muestra un estado vacío que explica cómo añadir la primera y enlaza a la captura

### Requirement: Índice navegable de categorías

El recetario SHALL incluir un índice con las categorías presentes que permita saltar a cada sección, con navegación por teclado y sin desbordar en pantallas pequeñas.

#### Scenario: Salto a una categoría

- **WHEN** una persona activa una categoría del índice
- **THEN** la vista se desplaza a la sección correspondiente y el foco sigue siendo visible

#### Scenario: Índice en móvil

- **WHEN** el recetario se abre en el ancho de un móvil
- **THEN** el índice sigue siendo utilizable sin desbordamiento horizontal

#### Scenario: Cambio de categoría activa

- **WHEN** la persona se desplaza entre secciones
- **THEN** el índice refleja la sección visible sin tapar el contenido

### Requirement: Tarjetas reutilizadas

Las tarjetas del recetario SHALL mostrar la misma información que las de la biblioteca —miniatura del vídeo cuando exista, título, tiempo, dificultad y etiquetas— y SHALL abrir el detalle de la receta.

#### Scenario: Abrir una receta desde el recetario

- **WHEN** una persona selecciona una tarjeta del recetario
- **THEN** se abre el detalle de esa receta

#### Scenario: Receta sin vídeo

- **WHEN** una receta no tiene vídeo de origen
- **THEN** su tarjeta se muestra sin miniatura y sin un hueco reservado
