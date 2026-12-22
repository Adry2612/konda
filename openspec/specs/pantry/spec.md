# pantry Specification

## Purpose
Registra lo que hay disponible en casa y responde a la pregunta más inmediata de quien cocina: qué recetas guardadas puede preparar ahora mismo y qué le falta para las demás.

## Requirements

### Requirement: Registro de ingredientes disponibles

El sistema SHALL permitir añadir ingredientes a la despensa con nombre obligatorio y cantidad y unidad opcionales, y SHALL normalizar el nombre para compararlo con las recetas.

#### Scenario: Alta de un ingrediente

- **WHEN** una persona añade un ingrediente con nombre válido
- **THEN** aparece en su despensa y participa en el cálculo de sugerencias

#### Scenario: Nombre duplicado

- **WHEN** una persona añade un ingrediente que ya existe con el mismo nombre normalizado
- **THEN** el sistema no crea un duplicado y actualiza la cantidad si se indicó una nueva

#### Scenario: Nombre vacío

- **WHEN** una persona intenta añadir un ingrediente sin nombre
- **THEN** el sistema rechaza la operación y muestra el campo como obligatorio

### Requirement: Edición y eliminación de la despensa

El sistema SHALL permitir modificar la cantidad de un ingrediente y eliminarlo de la despensa, con efecto inmediato en las sugerencias.

#### Scenario: Actualización de cantidad

- **WHEN** una persona cambia la cantidad de un ingrediente existente
- **THEN** la despensa muestra el nuevo valor y las sugerencias se recalculan

#### Scenario: Eliminación de un ingrediente

- **WHEN** una persona elimina un ingrediente de su despensa
- **THEN** deja de contar como disponible en todas las sugerencias

### Requirement: Persistencia de la despensa por usuario

La despensa SHALL pertenecer a la cuenta de la persona y MUST estar disponible en cualquier sesión o dispositivo donde inicie sesión.

#### Scenario: Despensa en otro dispositivo

- **WHEN** una persona inicia sesión en otro dispositivo
- **THEN** encuentra los mismos ingredientes que tenía en el primero

### Requirement: Ranking de recetas cocinables

El sistema SHALL clasificar las recetas de la biblioteca según los ingredientes disponibles, distinguiendo entre recetas completas y recetas a las que les falta un máximo de dos ingredientes, y SHALL ordenarlas por cobertura y tiempo total.

#### Scenario: Receta completa

- **WHEN** una receta requiere únicamente ingredientes presentes en la despensa
- **THEN** aparece en el grupo de recetas que se pueden cocinar ya

#### Scenario: Receta casi completa

- **WHEN** a una receta le faltan uno o dos ingredientes
- **THEN** aparece en el grupo de casi listas indicando exactamente qué falta

#### Scenario: Receta con faltantes excesivos

- **WHEN** a una receta le faltan más de dos ingredientes
- **THEN** no se propone en el ranking principal

#### Scenario: Sin despensa registrada

- **WHEN** una persona no ha añadido ningún ingrediente
- **THEN** el sistema no muestra un ranking vacío sin explicación, sino una invitación a registrar su despensa

### Requirement: Sustituciones sugeridas y no aplicadas

El sistema SHALL poder proponer sustituciones para ingredientes faltantes, presentarlas como sugerencias revisables y MUST NOT alterar la receta ni la despensa sin confirmación de la persona.

#### Scenario: Sustitución propuesta

- **WHEN** hay un ingrediente faltante y el sistema dispone de una sustitución razonable
- **THEN** la muestra junto al faltante, indicando que es una sugerencia

#### Scenario: Sustitución descartada

- **WHEN** una persona ignora o descarta una sustitución sugerida
- **THEN** la receta y la despensa permanecen sin cambios

#### Scenario: Fallo al generar sustituciones

- **WHEN** la sugerencia no se puede generar por un error del proveedor de IA
- **THEN** el ranking de recetas sigue mostrándose y solo se indica que las sustituciones no están disponibles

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
