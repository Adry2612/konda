# Spec Delta

## ADDED Requirements

### Requirement: Acceso a pendientes desde el recetario

El recetario SHALL enlazar a la página de pendientes y SHALL indicar cuántas recetas hay en la cola. La comanda de captura y la portada de Inicio MUST NOT mostrar ese enlace ni el contador. El contador SHALL actualizarse tras importar, guardar o descartar una pendiente.

#### Scenario: Acceso desde el recetario

- **WHEN** una persona con recetas pendientes abre el recetario
- **THEN** ve el enlace a pendientes con el número de recetas en cola junto a las acciones de la cabecera
- **AND** el enlace abre la lista de pendientes

#### Scenario: Contador tras importar

- **WHEN** una persona importa un archivo con cuatro recetas y vuelve al recetario
- **THEN** el contador indica que hay cuatro recetas pendientes

#### Scenario: Inicio sin el acceso

- **WHEN** una persona abre Inicio
- **THEN** la portada no muestra el enlace ni el contador de pendientes

#### Scenario: Captura sin el acceso

- **WHEN** una persona abre la pantalla de nueva receta
- **THEN** la comanda no muestra el enlace ni el contador de pendientes
- **AND** el resto de la comanda sigue funcionando igual

#### Scenario: Cola vacía

- **WHEN** la persona ha guardado o descartado todas sus pendientes
- **THEN** el recetario no muestra un contador engañoso
- **AND** el enlace lleva al estado vacío de pendientes

## REMOVED Requirements

### Requirement: Acceso a pendientes desde la biblioteca

**Reason**: La portada pasa a ser Inicio y el listado completo vive en el recetario, así que la cola deja de consultarse desde la biblioteca.

**Migration**: Usar el enlace con contador de la cabecera del recetario (`/recetario`); Inicio y la captura dejan de mostrarlo.
