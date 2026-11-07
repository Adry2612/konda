# Spec Delta

## ADDED Requirements

### Requirement: Temperaturas en el Service Mode

El Service Mode SHALL mostrar las temperaturas del paso actual junto a su duración, con el contexto y la procedencia, sin alterar el temporizador ni la navegación entre pasos.

#### Scenario: Paso con temperaturas

- **WHEN** la persona llega a un paso con temperaturas
- **THEN** la vista de cocina muestra el valor, el contexto y, si procede, la insignia de sugerencia

#### Scenario: Paso sin temperaturas

- **WHEN** el paso actual no tiene temperaturas
- **THEN** no se muestra ninguna fila de temperatura
- **AND** el temporizador y la navegación siguen funcionando igual

#### Scenario: Cambio de paso

- **WHEN** la persona avanza a otro paso
- **THEN** las temperaturas mostradas corresponden al paso nuevo
- **AND** el temporizador del paso anterior conserva su estado
