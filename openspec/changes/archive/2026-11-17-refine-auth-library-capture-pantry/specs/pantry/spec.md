# Spec Delta

## ADDED Requirements

### Requirement: Sugerencias de ingredientes al añadir a la despensa

El campo de nombre de la despensa SHALL ofrecer sugerencias mientras se escribe, combinando un catálogo curado de ingredientes con los nombres ya usados en las recetas y en la propia despensa. Las sugerencias SHALL filtrarse sin distinguir mayúsculas ni acentos, elegir una SHALL rellenar su forma canónica y la persona SHALL poder guardar un nombre libre. El control MUST NOT crear duplicados y SHALL funcionar con teclado y tecnologías de asistencia.

#### Scenario: Sugerencias al escribir

- **WHEN** una persona escribe las primeras letras de un ingrediente
- **THEN** ve coincidencias del catálogo y de su historial
- **AND** la búsqueda ignora mayúsculas y acentos

#### Scenario: Elegir una sugerencia

- **WHEN** una persona elige una sugerencia
- **THEN** el campo queda con el nombre canónico de esa sugerencia
- **AND** el alta sigue el mismo camino y normalización que un nombre escrito a mano

#### Scenario: Nombre libre

- **WHEN** ninguna sugerencia representa el ingrediente que la persona quiere añadir
- **THEN** puede guardar el nombre escrito sin elegir una sugerencia

#### Scenario: Historial propio

- **WHEN** una persona ya usó un ingrediente en una receta o en su despensa
- **THEN** ese nombre aparece entre las sugerencias aunque no esté en el catálogo curado

#### Scenario: Sin coincidencias

- **WHEN** lo escrito no coincide con ninguna sugerencia
- **THEN** el listado de sugerencias no se muestra
- **AND** el campo sigue aceptando el nombre libre

#### Scenario: Teclado y lector de pantalla

- **WHEN** una persona recorre las sugerencias con el teclado
- **THEN** puede moverse con las flechas, elegir con Intro, cerrar con Escape y cerrar al salir del campo
- **AND** el control anuncia su estado como combobox
