# Spec Delta

## MODIFIED Requirements

### Requirement: Marca Konda

El sistema SHALL usar el sello rojo oficial de Konda como logotipo en el icono de la aplicación y de la pestaña, en la pantalla de acceso y en el encabezado del armazón autenticado, siempre con una etiqueta accesible que lo identifique. MUST NOT usar la variante oscura como icono de la aplicación ni como logo de la pantalla de acceso.

#### Scenario: Sello en el encabezado

- **WHEN** se muestra el encabezado autenticado
- **THEN** aparece el sello rojo junto al nombre Konda
- **AND** el enlace de inicio conserva un nombre accesible

#### Scenario: Icono de la aplicación

- **WHEN** se abre Konda en una pestaña o se añade a la pantalla de inicio
- **THEN** se usa el sello rojo como favicon e icono

#### Scenario: Sello en el acceso

- **WHEN** se muestra la pantalla de acceso
- **THEN** aparece el sello rojo como logotipo de Konda
- **AND** la imagen tiene un nombre accesible

#### Scenario: Sello decorativo repetido

- **WHEN** la marca se usa como elemento meramente decorativo en una tarjeta o estado vacío
- **THEN** se oculta a las tecnologías de asistencia para no duplicar la etiqueta
