# Spec Delta

## Purpose

Es la memoria culinaria de cada persona: conserva las recetas extraídas y permite encontrarlas, filtrarlas y consultarlas cuando toca cocinar.

## ADDED Requirements

### Requirement: Persistencia de recetas por usuario

El sistema SHALL guardar cada receta confirmada en la cuenta de quien la creó, conservando su estructura completa, sus etiquetas y su URL de origen cuando exista.

#### Scenario: Receta guardada disponible después

- **WHEN** una persona vuelve a la aplicación tras cerrar sesión o cambiar de dispositivo
- **THEN** sus recetas siguen disponibles con el mismo contenido y etiquetas

#### Scenario: Receta con origen de texto

- **WHEN** una receta se creó a partir de texto pegado
- **THEN** se guarda sin URL de origen y el detalle no muestra un enlace de vídeo

### Requirement: Listado tipo Menu Board

El sistema SHALL presentar las recetas guardadas como tarjetas con título, tiempo total, dificultad y etiquetas principales, ordenadas por fecha de incorporación descendente.

#### Scenario: Biblioteca con recetas

- **WHEN** una persona con recetas abre la biblioteca
- **THEN** ve sus tarjetas con los datos resumidos y puede abrir cualquiera de ellas

#### Scenario: Biblioteca vacía

- **WHEN** una persona sin recetas abre la biblioteca
- **THEN** ve un estado vacío que explica cómo añadir la primera receta y enlaza a la captura

### Requirement: Búsqueda por texto

El sistema SHALL permitir buscar recetas por coincidencia en el título y en los nombres de ingredientes, sin distinguir mayúsculas ni acentos.

#### Scenario: Coincidencia en el título

- **WHEN** una persona escribe parte del título de una receta
- **THEN** el listado se reduce a las recetas cuyo título coincide

#### Scenario: Coincidencia en ingredientes

- **WHEN** una persona busca un ingrediente que aparece en varias recetas
- **THEN** el listado incluye esas recetas aunque el ingrediente no esté en el título

#### Scenario: Sin resultados

- **WHEN** la búsqueda no coincide con ninguna receta
- **THEN** el sistema lo indica y ofrece limpiar la búsqueda

### Requirement: Filtros combinables por etiquetas

El sistema SHALL permitir filtrar por tipo de comida, tipo de plato y tiempo máximo de elaboración, combinando los filtros entre sí y mostrando cuáles están activos.

#### Scenario: Varios filtros a la vez

- **WHEN** una persona activa un tipo de comida y un tiempo máximo
- **THEN** el listado muestra solo las recetas que cumplen ambos criterios

#### Scenario: Limpieza de filtros

- **WHEN** una persona limpia los filtros activos
- **THEN** el listado vuelve a mostrar todas sus recetas en el orden por defecto

### Requirement: Detalle completo de la receta

El sistema SHALL mostrar en el detalle el título, los tiempos, la dificultad, los ingredientes con cantidades, los pasos numerados, las etiquetas y las estimaciones señaladas como tales.

#### Scenario: Consulta del detalle

- **WHEN** una persona abre una receta de su biblioteca
- **THEN** ve todos los datos estructurados y un acceso directo a iniciar el Service Mode

#### Scenario: Receta inexistente o ajena

- **WHEN** una persona abre el identificador de una receta que no existe o no le pertenece
- **THEN** el sistema muestra una página de no encontrado sin filtrar datos de la receta

### Requirement: Eliminación de recetas

El sistema SHALL permitir eliminar una receta propia previa confirmación explícita y MUST excluirla de la biblioteca y de las sugerencias de despensa de inmediato.

#### Scenario: Eliminación confirmada

- **WHEN** una persona confirma la eliminación de una receta
- **THEN** la receta desaparece de su biblioteca y deja de aparecer en las sugerencias

#### Scenario: Eliminación cancelada

- **WHEN** una persona abre la confirmación y cancela
- **THEN** la receta permanece intacta
