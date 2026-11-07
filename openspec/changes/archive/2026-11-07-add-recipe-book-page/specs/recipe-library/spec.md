# Spec Delta

## MODIFIED Requirements

### Requirement: Recetario por categoría de plato

La biblioteca SHALL clasificar cada receta en una categoría de plato y SHALL permitir filtrar por ella. La página de inicio SHALL mostrar las recetas como una lista plana ordenada por fecha de incorporación, sin agrupar por categoría; la exploración agrupada corresponde a la página de recetario.

#### Scenario: Biblioteca sin filtros

- **WHEN** una persona abre la página de inicio sin búsqueda ni filtros
- **THEN** las recetas aparecen en una lista plana ordenada de más reciente a más antigua
- **AND** no se muestran encabezados de categoría ni secciones agrupadas

#### Scenario: Filtro por categoría

- **WHEN** una persona elige una categoría en el filtro de la biblioteca
- **THEN** solo se muestran las recetas de esa categoría en una cuadrícula plana

#### Scenario: Búsqueda con categorías

- **WHEN** una persona busca por título o ingrediente
- **THEN** los resultados se muestran sin agrupar y respetan la categoría si además está filtrada

#### Scenario: Categoría sin recetas

- **WHEN** el filtro de categoría no devuelve resultados
- **THEN** se muestra el estado de «sin resultados» con la opción de limpiar filtros
