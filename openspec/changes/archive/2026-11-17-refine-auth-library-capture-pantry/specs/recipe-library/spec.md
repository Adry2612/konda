# Spec Delta

## ADDED Requirements

### Requirement: Menú visual de filtros de la biblioteca

La biblioteca SHALL ofrecer un menú de filtros accesible con una portada por categoría de plato, un selector de tiempo de comida, tipo de plato, tiempo máximo y búsqueda por texto. Los filtros SHALL combinarse entre sí, reflejarse en la URL, mostrar cuáles están activos y poder limpiarse. Las portadas SHALL tener texto alternativo y una reserva cuando falten. El menú MUST NOT desbordar horizontalmente a 375 px ni introducir tokens visuales nuevos.

#### Scenario: Abrir el menú de filtros

- **WHEN** una persona abre la biblioteca
- **THEN** puede abrir un menú con las portadas de las categorías y los filtros disponibles
- **AND** el menú indica la categoría y los filtros activos

#### Scenario: Elegir una categoría visual

- **WHEN** una persona selecciona la portada de una categoría
- **THEN** el listado muestra solo las recetas de esa categoría
- **AND** la portada seleccionada se distingue del resto

#### Scenario: Combinar filtros

- **WHEN** una persona combina una categoría con un tiempo de comida y un tiempo máximo
- **THEN** el listado muestra solo las recetas que cumplen todos los criterios

#### Scenario: Filtros activos y limpieza

- **WHEN** una persona revisa los filtros aplicados
- **THEN** ve cada filtro activo y puede quitarlo por separado o limpiarlos todos
- **AND** el listado vuelve al orden por defecto al limpiar

#### Scenario: Persistencia en la URL

- **WHEN** una persona recarga o comparte la vista filtrada
- **THEN** el menú y el listado conservan los mismos filtros

#### Scenario: Categoría sin portada

- **WHEN** falta la imagen de una categoría
- **THEN** la tarjeta mantiene su nombre y una reserva visual legible
- **AND** la categoría sigue siendo seleccionable

#### Scenario: Teclado y pantalla pequeña

- **WHEN** una persona recorre el menú con el teclado o lo abre a 375 px
- **THEN** el foco es visible, Escape cierra el menú y las portadas se alcanzan con Tab
- **AND** no hay solapamientos ni scroll horizontal
