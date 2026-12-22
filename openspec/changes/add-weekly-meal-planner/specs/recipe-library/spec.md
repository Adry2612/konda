# Spec Delta

## ADDED Requirements

### Requirement: Recetas recientes en Inicio

Inicio SHALL presentar las últimas recetas añadidas como tarjetas con título, tiempo total, dificultad y etiquetas principales, ordenadas por fecha de incorporación descendente, y SHALL abrir el detalle al seleccionar una.

#### Scenario: Inicio con recetas recientes

- **WHEN** una persona con recetas abre Inicio y hoy no tiene comidas planificadas
- **THEN** ve sus últimas recetas como tarjetas con los datos resumidos y puede abrir cualquiera de ellas

#### Scenario: Inicio sin recetas

- **WHEN** una persona sin recetas abre Inicio
- **THEN** ve un estado vacío que explica cómo añadir la primera receta y enlaza a la captura

## REMOVED Requirements

### Requirement: Listado tipo Menu Board

**Reason**: La portada deja de ser el listado cronológico completo; el listado filtrable se traslada al recetario y en Inicio solo quedan las últimas recetas.

**Migration**: Consultar la colección completa y sus filtros en el recetario (`/recetario`); Inicio conserva una selección de las últimas recetas añadidas.

### Requirement: Búsqueda por texto

**Reason**: El listado filtrable deja de vivir en Inicio y se traslada al recetario.

**Migration**: Usar la búsqueda del menú de filtros del recetario (`/recetario`), que mantiene la coincidencia por título e ingredientes sin distinguir mayúsculas ni acentos.

### Requirement: Filtros combinables por etiquetas

**Reason**: El listado filtrable deja de vivir en Inicio y se traslada al recetario.

**Migration**: Usar los filtros del menú del recetario (`/recetario`), que se combinan y se reflejan en la URL igual que antes.

### Requirement: Menú visual de filtros de la biblioteca

**Reason**: El menú de portadas acompaña al listado completo, que ahora es el recetario.

**Migration**: Abrir el menú de filtros desde la cabecera del recetario (`/recetario`); las portadas, los chips activos y la limpieza se conservan.
