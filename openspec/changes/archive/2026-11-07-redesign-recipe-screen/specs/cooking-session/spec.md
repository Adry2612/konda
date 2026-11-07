# Spec Delta

## ADDED Requirements

### Requirement: Cantidades ajustadas en el Service Mode

El Service Mode SHALL usar los comensales elegidos en el detalle para mostrar las cantidades de la checklist de preparación, y SHALL indicar cuando estén ajustadas respecto a la receta original.

#### Scenario: Inicio con comensales ajustados

- **WHEN** una persona inicia el Service Mode tras cambiar los comensales en el detalle
- **THEN** la checklist muestra las cantidades escaladas y los comensales elegidos

#### Scenario: Inicio sin ajuste

- **WHEN** la persona inicia el Service Mode sin haber cambiado los comensales
- **THEN** la checklist muestra las cantidades originales

#### Scenario: Valor no válido

- **WHEN** el valor de comensales recibido no es un entero válido
- **THEN** se usan los comensales de la receta sin mostrar un error

### Requirement: Utensilios en la checklist de preparación

El Service Mode SHALL mostrar los utensilios necesarios junto a la checklist de ingredientes, para poder reunirlos antes de empezar, y SHALL permitir marcarlos igual que los ingredientes.

#### Scenario: Utensilios disponibles

- **WHEN** la receta tiene utensilios
- **THEN** la preparación los lista y permite marcarlos como reunidos

#### Scenario: Sin utensilios

- **WHEN** la receta no tiene utensilios
- **THEN** la preparación muestra solo los ingredientes

#### Scenario: Progreso de preparación

- **WHEN** se marcan ingredientes y utensilios
- **THEN** el progreso de preparación refleja el conjunto
