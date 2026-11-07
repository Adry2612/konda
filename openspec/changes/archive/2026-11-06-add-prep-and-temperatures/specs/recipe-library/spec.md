# Spec Delta

## ADDED Requirements

### Requirement: Mise en place al inicio del detalle

El detalle de la receta SHALL mostrar el mise en place, cuando exista, en un bloque propio antes de los ingredientes y de los pasos, con una etiqueta visible y sin numerarlo ni contarlo como paso.

#### Scenario: Receta con mise en place

- **WHEN** una persona abre una receta con mise en place
- **THEN** ve el bloque «Mise en place» antes de los ingredientes
- **AND** cada tarea aparece como elemento de preparación, no como paso numerado

#### Scenario: Receta sin mise en place

- **WHEN** la receta no tiene mise en place
- **THEN** el bloque no se muestra y no queda un hueco vacío

#### Scenario: Numeración de los pasos

- **WHEN** la receta tiene mise en place y tres pasos
- **THEN** los pasos se numeran del 1 al 3
- **AND** el mise en place no altera esa numeración

### Requirement: Temperaturas en los pasos del detalle

El detalle SHALL mostrar bajo cada paso sus temperaturas con el contexto y la procedencia, en grados Celsius y, en inglés, también en Fahrenheit. Las temperaturas sugeridas SHALL llevar una insignia visible.

#### Scenario: Paso con temperatura de la receta

- **WHEN** un paso tiene una temperatura con procedencia «receta»
- **THEN** se muestra el valor y el contexto sin insignia de sugerencia

#### Scenario: Paso con temperatura sugerida

- **WHEN** un paso tiene una temperatura con procedencia «sugerida»
- **THEN** se muestra el valor, el contexto y una insignia «Sugerida»

#### Scenario: Interfaz en inglés

- **WHEN** la interfaz está en inglés y el paso indica 180 °C
- **THEN** se muestran 180 °C y su equivalente en °F

#### Scenario: Paso sin temperatura

- **WHEN** un paso no tiene temperaturas
- **THEN** no se añade ninguna fila ni hueco
