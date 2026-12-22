# Spec Delta

## MODIFIED Requirements

### Requirement: Clasificación básica de la receta

Cada receta SHALL llevar cuatro datos de clasificación: tipo de cocinado, momento del día, tipo de comida e ingrediente principal, y SHALL poder marcarse como receta fit. Además, MAY incluir hasta cuatro etiquetas curadas conforme al requisito de etiquetas. La revisión y el detalle SHALL mostrar la clasificación como texto, sin controles para cambiarla.

#### Scenario: Receta clasificada

- **WHEN** se extrae una receta
- **THEN** incluye su tipo de cocinado (por ejemplo horno, sartén o guiso), su momento del día, su tipo de comida (dulce, salado, repostería, salsas, panadería o bebida) y su ingrediente principal

#### Scenario: Corrección en la revisión

- **WHEN** una persona revisa el borrador
- **THEN** ve el tipo de cocinado, el momento del día, el tipo de comida y el ingrediente principal como texto y no puede cambiarlos antes de guardar

#### Scenario: Etiquetas libres

- **WHEN** el modelo propone etiquetas fuera de la lista cerrada
- **THEN** se descartan y no aparecen en la revisión ni en la receta guardada

## ADDED Requirements

### Requirement: Determinación de receta fit

La extracción SHALL marcar una receta como fit cuando la fuente comunique una intención fit o saludable y los macros estimados sean coherentes con ese perfil, y SHALL dejarla sin marcar en caso contrario. El marcado SHALL basarse en la fuente y en los macros, sin inventar un perfil fit cuando no haya señales.

#### Scenario: Fuente con señales fit

- **WHEN** el vídeo o el texto comunica una intención fit o saludable y los macros estimados la respaldan
- **THEN** el borrador se marca como receta fit

#### Scenario: Fuente sin señales fit

- **WHEN** la fuente no comunica una intención fit ni saludable
- **THEN** el borrador queda sin marcar como fit

#### Scenario: Señales sin respaldo de macros

- **WHEN** la fuente menciona «fit» o «saludable» pero los macros estimados no son coherentes con ese perfil
- **THEN** el borrador no se marca como fit
