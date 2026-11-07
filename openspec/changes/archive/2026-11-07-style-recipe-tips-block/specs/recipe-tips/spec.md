# Spec Delta

## MODIFIED Requirements

### Requirement: Consejos en el detalle de la receta

El detalle de la receta SHALL mostrar los consejos en el bloque carmesí definido para los consejos en `interface-foundation`, bajo los pasos y antes del bloque de maridaje, sin interferir con la lectura de los pasos.

#### Scenario: Detalle con consejos

- **WHEN** una persona abre una receta con consejos
- **THEN** ve el bloque de consejos después de los pasos y antes de «Para acompañar»
- **AND** cada consejo se lee como una recomendación independiente

#### Scenario: Detalle sin consejos

- **WHEN** una receta no tiene consejos
- **THEN** el bloque no se muestra y el maridaje sube sin dejar un espacio reservado
