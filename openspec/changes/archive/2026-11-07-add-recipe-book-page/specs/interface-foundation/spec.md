# Spec Delta

## MODIFIED Requirements

### Requirement: Armazón de navegación

El sistema SHALL ofrecer una navegación persistente hacia Biblioteca, Recetario, Despensa y Ajustes que indique la sección activa, funcione con teclado y se adapte a pantallas pequeñas sin ocultar accesos esenciales.

#### Scenario: Sección activa

- **WHEN** una persona está en la despensa
- **THEN** el elemento de navegación de despensa aparece como activo y los demás como inactivos

#### Scenario: Recetario activo

- **WHEN** una persona está en el recetario
- **THEN** el elemento de navegación del recetario aparece como activo
- **AND** el detalle de una receta abierta desde el recetario no marca Recetario como activo

#### Scenario: Navegación por teclado

- **WHEN** una persona recorre la navegación con Tab y activa un elemento con Intro
- **THEN** el foco es visible en todo momento y la sección correspondiente se abre

#### Scenario: Pantalla pequeña

- **WHEN** la ventana se reduce al ancho de un móvil
- **THEN** la navegación sigue dando acceso a las cuatro secciones sin desbordar horizontalmente
