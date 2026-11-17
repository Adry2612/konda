# Spec Delta

## ADDED Requirements

### Requirement: Acceso a pendientes desde la biblioteca

La biblioteca SHALL enlazar a la página de pendientes y SHALL indicar cuántas recetas hay en la cola. La comanda de captura MUST NOT mostrar ese enlace ni el contador. El contador SHALL actualizarse tras importar, guardar o descartar una pendiente.

#### Scenario: Acceso desde la biblioteca

- **WHEN** una persona con recetas pendientes abre la biblioteca
- **THEN** ve el enlace a pendientes con el número de recetas en cola junto a «Nueva receta»
- **AND** el enlace abre la lista de pendientes

#### Scenario: Contador tras importar

- **WHEN** una persona importa un archivo con cuatro recetas y vuelve a la biblioteca
- **THEN** el contador indica que hay cuatro recetas pendientes

#### Scenario: Captura sin el acceso

- **WHEN** una persona abre la pantalla de nueva receta
- **THEN** la comanda no muestra el enlace ni el contador de pendientes
- **AND** el resto de la comanda sigue funcionando igual

#### Scenario: Cola vacía

- **WHEN** la persona ha guardado o descartado todas sus pendientes
- **THEN** la biblioteca no muestra un contador engañoso
- **AND** el enlace lleva al estado vacío de pendientes

## REMOVED Requirements

### Requirement: Entrada desde la captura

**Reason**: El acceso a la cola se traslada a la cabecera de la biblioteca para descongestionar la comanda de captura.

**Migration**: Usar el enlace con contador de la biblioteca; la captura deja de mostrar el contador y el enlace.
