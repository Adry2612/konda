# Spec Delta

## ADDED Requirements

### Requirement: Recetario por categoría de plato

La biblioteca SHALL clasificar cada receta en una categoría de plato y SHALL permitir filtrar por ella. Cuando no haya búsqueda ni filtros activos, SHALL agrupar las recetas por categoría y mostrar solo los grupos que tengan recetas.

#### Scenario: Biblioteca sin filtros

- **WHEN** una persona abre la biblioteca sin búsqueda ni filtros
- **THEN** las recetas aparecen agrupadas bajo el nombre de su categoría, en el orden definido de categorías
- **AND** las categorías sin recetas no muestran encabezado

#### Scenario: Filtro por categoría

- **WHEN** una persona elige una categoría en el filtro
- **THEN** solo se muestran las recetas de esa categoría, en una cuadrícula sin encabezados de grupo

#### Scenario: Búsqueda con categorías

- **WHEN** una persona busca por título o ingrediente
- **THEN** los resultados se muestran sin agrupar y respetan la categoría si además está filtrada

#### Scenario: Categoría sin recetas

- **WHEN** el filtro de categoría no devuelve resultados
- **THEN** se muestra el estado de «sin resultados» con la opción de limpiar filtros

### Requirement: Paso de uso de cada ingrediente

El detalle de la receta SHALL indicar, para cada ingrediente con referencia disponible, el primer paso en el que se usa, y SHALL mostrar los ingredientes en el orden en que aparecen en la receta.

#### Scenario: Ingrediente con paso

- **WHEN** un ingrediente tiene asociado un primer paso
- **THEN** el detalle muestra «Paso N» junto al ingrediente

#### Scenario: Ingrediente sin paso

- **WHEN** un ingrediente no tiene paso asociado, por ejemplo en recetas anteriores al cambio
- **THEN** el detalle lo muestra sin la referencia y sin huecos ni marcadores vacíos

#### Scenario: Orden de los ingredientes

- **WHEN** se muestra la lista de ingredientes
- **THEN** aparece en el orden guardado, que corresponde al orden de aparición en los pasos
