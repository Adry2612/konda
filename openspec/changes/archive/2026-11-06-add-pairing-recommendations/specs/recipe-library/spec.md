# Spec Delta

## ADDED Requirements

### Requirement: Bloque de maridaje en el detalle

El detalle de la receta SHALL incluir un bloque «Para acompañar» después de los pasos y los macros, con las recomendaciones guardadas o la acción de generarlas, sin impedir la lectura ni el resto de acciones de la receta.

#### Scenario: Recomendaciones existentes

- **WHEN** una persona abre una receta con recomendaciones guardadas
- **THEN** el bloque las muestra sin pedir la clave de nuevo

#### Scenario: Sin recomendaciones

- **WHEN** una receta todavía no tiene recomendaciones
- **THEN** el bloque muestra la acción de generarlas y explica que usará la clave de IA

#### Scenario: Error de generación

- **WHEN** la generación falla
- **THEN** el error queda dentro del bloque
- **AND** los ingredientes, los pasos y el resto de la receta siguen visibles
