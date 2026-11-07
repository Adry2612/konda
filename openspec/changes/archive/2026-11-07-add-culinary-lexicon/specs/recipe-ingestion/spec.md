# Spec Delta

## ADDED Requirements

### Requirement: Anotaciones del lexicón en la revisión

La revisión del borrador SHALL anotar los términos del lexicón en los mismos textos que el detalle, sin modificar el borrador ni el texto que se guardará al confirmar.

#### Scenario: Término durante la revisión

- **WHEN** una persona revisa un borrador con un término conocido
- **THEN** el término aparece anotado y muestra su definición
- **AND** el borrador conserva exactamente el texto extraído

#### Scenario: Abrir una definición

- **WHEN** una persona abre y cierra una definición durante la revisión
- **THEN** el borrador no cambia, no se marca como editado y no se pierde el foco del formulario

#### Scenario: Guardado posterior

- **WHEN** una persona guarda el borrador después de consultar una definición
- **THEN** la receta se guarda con el texto original, sin marcas de anotación
