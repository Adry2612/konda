# Spec Delta

## ADDED Requirements

### Requirement: Narración de pasos en el Service Mode

Con el modo The Bear activo y una receta con narración, el Service Mode SHALL mostrar en cada paso el nombre del personaje y la instrucción narrada, manteniendo el temporizador, la navegación y el resto del comportamiento sin cambios.

#### Scenario: Paso narrado

- **WHEN** una persona avanza a un paso en el Service Mode con el modo activo
- **THEN** ve el nombre del personaje y la instrucción narrada de ese paso

#### Scenario: Temporizador intacto

- **WHEN** un paso narrado tiene una duración
- **THEN** el temporizador usa la duración original del paso y funciona igual que sin el modo

#### Scenario: Modo desactivado

- **WHEN** el modo está desactivado
- **THEN** el Service Mode muestra la instrucción original y ningún personaje
