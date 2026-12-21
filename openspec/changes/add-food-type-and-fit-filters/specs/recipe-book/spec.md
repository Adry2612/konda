# Spec Delta

## ADDED Requirements

### Requirement: Barra de botones de filtro del recetario

El recetario SHALL mostrar, entre el buscador y las portadas de categoría, una barra con botones para filtrar por momento del día, por tipo de comida (dulce, salado, repostería, salsas, panadería o bebida) y por recetas fit. Los botones SHALL reflejar cuál está activo, combinarse entre sí y con el buscador, y persistir en la URL. La barra MUST NOT desbordar horizontalmente a 375 px ni introducir tokens visuales nuevos.

#### Scenario: Barra visible bajo el buscador

- **WHEN** una persona abre el recetario sin categoría elegida
- **THEN** ve el buscador y, debajo, la barra con los botones de momento del día, tipo de comida y recetas fit
- **AND** las portadas de categoría quedan por debajo de la barra

#### Scenario: Filtrar por momento del día

- **WHEN** una persona activa un botón de momento del día, por ejemplo «Almuerzo»
- **THEN** el listado muestra solo las recetas de ese momento
- **AND** el botón activo se distingue del resto

#### Scenario: Filtrar por tipo de comida

- **WHEN** una persona activa un botón de tipo de comida, por ejemplo «Repostería»
- **THEN** el listado muestra solo las recetas de ese tipo
- **AND** el botón activo se distingue del resto

#### Scenario: Mostrar recetas fit

- **WHEN** una persona activa el botón de recetas fit
- **THEN** el listado muestra solo las recetas marcadas como fit
- **AND** al desactivarlo vuelve a mostrar todas las recetas

#### Scenario: Combinar y persistir en la URL

- **WHEN** una persona combina un momento del día, un tipo de comida y el filtro fit
- **THEN** el listado muestra solo las recetas que cumplen todos los criterios
- **AND** al recargar o compartir la vista se conservan los mismos filtros

#### Scenario: Pantalla estrecha

- **WHEN** una persona abre el recetario a 375 px
- **THEN** la barra se recorre con el teclado y el dedo sin desbordamiento horizontal
- **AND** los botones conservan objetivos táctiles de al menos 44 px
