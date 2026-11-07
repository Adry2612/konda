# Spec Delta

## MODIFIED Requirements

### Requirement: Marca Konda

El sistema SHALL mostrar la marca Konda con sus logotipos oficiales: el logotipo principal como icono de la aplicación y de la pestaña, y la variante roja en el encabezado del armazón autenticado, siempre con una etiqueta accesible que la identifique.

#### Scenario: Sello en el encabezado

- **WHEN** se muestra el encabezado autenticado
- **THEN** aparece el logotipo rojo junto al nombre Konda
- **AND** el enlace de inicio conserva un nombre accesible

#### Scenario: Icono de la aplicación

- **WHEN** se abre Konda en una pestaña o se añade a la pantalla de inicio
- **THEN** se usa el logotipo principal como favicon e icono

#### Scenario: Sello decorativo repetido

- **WHEN** la marca se usa como elemento meramente decorativo en una tarjeta o estado vacío
- **THEN** se oculta a las tecnologías de asistencia para no duplicar la etiqueta
