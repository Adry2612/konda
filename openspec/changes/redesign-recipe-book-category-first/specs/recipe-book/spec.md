# Spec Delta

## MODIFIED Requirements

### Requirement: Exploración por tipo de plato

La aplicación SHALL ofrecer una página de recetario con un selector de categoría de plato y un buscador de texto como superficie principal. Elegir una categoría SHALL abrir su propia ruta (`/recetario/<categoría>`) y ocultar el selector; buscar o aplicar un filtro SHALL mostrar los resultados como lista plana, sin encabezados de categoría ni índice, ocultando el selector.

#### Scenario: Recetario con recetas

- **WHEN** una persona con recetas abre el recetario y elige una categoría
- **THEN** ve las recetas de esa categoría en una lista plana
- **AND** el selector de categorías desaparece

#### Scenario: Categoría vacía

- **WHEN** una persona abre una categoría que no tiene recetas
- **THEN** ve el estado de «sin resultados» y un enlace para volver al recetario

#### Scenario: Recetario vacío

- **WHEN** la persona no tiene ninguna receta
- **THEN** el recetario muestra un estado vacío que explica cómo añadir la primera y enlaza a la captura

#### Scenario: Recetario sin selección

- **WHEN** una persona abre el recetario sin categoría elegida y sin buscar
- **THEN** ve el selector de categorías y el buscador
- **AND** no se listan recetas

#### Scenario: Elegir una categoría

- **WHEN** una persona selecciona la portada de una categoría
- **THEN** se abre la ruta `/recetario/<categoría>`
- **AND** se muestran solo las recetas de esa categoría

#### Scenario: Buscar una receta

- **WHEN** una persona escribe un texto de búsqueda
- **THEN** se muestran las recetas que coinciden en una lista plana
- **AND** el selector de categorías desaparece

## REMOVED Requirements

### Requirement: Índice navegable de categorías

**Reason**: El recetario deja de agrupar las recetas por categoría; el acceso por tipo de plato se hace con el selector de categoría.

**Migration**: Elegir la categoría en el selector de la superficie principal del recetario en lugar de saltar a una sección.

## ADDED Requirements

### Requirement: Panel de selección del recetario

El recetario SHALL mostrar, en su superficie principal y sin modal, una portada por categoría de plato, un buscador de texto y selectores de tipo de comida, tipo de plato y tiempo máximo, y SHALL ocultarlos al abrir una categoría o al buscar. Las portadas SHALL tener texto alternativo y una reserva cuando falten. El panel MUST NOT desbordar horizontalmente a 375 px ni introducir tokens visuales nuevos.

#### Scenario: Panel en la superficie principal

- **WHEN** una persona abre el recetario
- **THEN** ve el buscador, las portadas de las categorías y los selectores sin tener que abrir un menú

#### Scenario: Panel oculto al navegar

- **WHEN** una persona abre una categoría o aplica una búsqueda
- **THEN** el panel de selección desaparece y queda solo el listado con un enlace para volver

#### Scenario: Persistencia en la URL

- **WHEN** una persona recarga o comparte la vista filtrada del recetario
- **THEN** el listado conserva los mismos filtros

#### Scenario: Categoría sin portada

- **WHEN** falta la imagen de una categoría
- **THEN** la portada mantiene su nombre y una reserva visual legible
- **AND** la categoría sigue siendo seleccionable

#### Scenario: Teclado y pantalla pequeña

- **WHEN** una persona recorre el panel con el teclado o lo abre a 375 px
- **THEN** el foco es visible y las portadas se alcanzan con Tab
- **AND** no hay solapamientos ni scroll horizontal
