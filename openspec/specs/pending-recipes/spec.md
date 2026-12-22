# pending-recipes Specification

## Purpose

Da a cada persona una cola propia de recetas importadas que puede revisar, guardar o descartar cuando le convenga, sin obligarla a terminar la captura en el mismo momento.

## Requirements

### Requirement: Cola persistente por cuenta

El sistema SHALL guardar las recetas importadas como pendientes asociadas a la cuenta que las importó, aunque la extracción se inicie en el acto, y SHALL conservarlas entre sesiones, recargas y cambios de dispositivo hasta que se guarden o se descarten.

#### Scenario: Revisión en otra sesión

- **WHEN** una persona importa un recetario, cierra la aplicación y vuelve días después
- **THEN** sus recetas pendientes siguen en la misma cola

#### Scenario: Pendiente de otra cuenta

- **WHEN** una persona intenta abrir un pendiente que pertenece a otra cuenta
- **THEN** el sistema responde como si no existiera y MUST NOT mostrar su contenido

### Requirement: Listado de pendientes

El sistema SHALL ofrecer una página de pendientes con el título, la miniatura cuando exista, el archivo de origen y la fecha de importación de cada receta, ordenadas de la más reciente a la más antigua. Cuando no haya pendientes SHALL mostrar un estado vacío con un enlace a la captura.

#### Scenario: Pendientes existentes

- **WHEN** una persona con recetas pendientes abre la página de pendientes
- **THEN** ve cada receta con su título, miniatura, archivo de origen y fecha
- **AND** puede abrir, guardar o descartar cada una

#### Scenario: Sin pendientes

- **WHEN** una persona sin recetas pendientes abre la página
- **THEN** ve un estado vacío que explica cómo importar un archivo y enlaza a la captura

#### Scenario: Pendiente sin imagen

- **WHEN** una receta pendiente no tiene portada
- **THEN** su fila se muestra sin hueco de imagen y sigue siendo legible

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

### Requirement: Revisión posterior de una pendiente

Al abrir una pendiente, el sistema SHALL extraer su receta con el mismo pipeline de revisión que una captura de texto y SHALL mostrar el borrador editable antes de guardarlo. Si la extracción falla, la pendiente SHALL seguir en la cola con un error comprensible y la opción de reintentar.

#### Scenario: Revisión correcta

- **WHEN** una persona abre una pendiente con clave de IA disponible
- **THEN** ve el borrador estructurado con ingredientes, pasos, portada y consejos
- **AND** puede corregir los campos antes de guardar

#### Scenario: Extracción fallida

- **WHEN** la extracción de una pendiente falla por clave, cuota o proveedor
- **THEN** la pendiente permanece en la cola
- **AND** el error se muestra junto a la acción de reintentar

#### Scenario: Sin clave de IA

- **WHEN** una persona sin clave de IA abre una pendiente
- **THEN** la pendiente no se pierde
- **AND** la interfaz explica que hace falta configurar la clave para extraerla

### Requirement: Guardado desde pendientes

El sistema SHALL guardar la receta confirmada en la biblioteca de la persona, SHALL retirarla de la lista de pendientes y SHALL conservar su portada y sus consejos. Si el guardado falla, la pendiente SHALL seguir disponible sin perder los cambios de la revisión.

#### Scenario: Guardado correcto

- **WHEN** una persona confirma una receta pendiente
- **THEN** la receta aparece en su biblioteca con portada y consejos
- **AND** deja de aparecer en la lista de pendientes

#### Scenario: Guardado fallido

- **WHEN** el guardado falla por un borrador incompleto o un error del servidor
- **THEN** la pendiente sigue en la cola
- **AND** los datos editados durante la revisión se conservan para reintentar

### Requirement: Descarte de una pendiente

El sistema SHALL permitir descartar una pendiente tras una confirmación explícita y MUST excluirla de la lista sin crear ninguna receta. Una pendiente descartada MUST NOT volver a aparecer al reimportar exactamente el mismo contenido.

#### Scenario: Descarte confirmado

- **WHEN** una persona confirma el descarte de una pendiente
- **THEN** la pendiente desaparece de la lista
- **AND** no se crea ninguna receta en la biblioteca

#### Scenario: Descarte cancelado

- **WHEN** una persona abre la confirmación de descarte y cancela
- **THEN** la pendiente permanece intacta en la cola
