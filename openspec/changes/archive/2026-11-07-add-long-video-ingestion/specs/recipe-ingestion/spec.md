# Spec Delta

## MODIFIED Requirements

### Requirement: Revisión antes de persistir

El sistema SHALL mostrar los borradores extraídos para que la persona los revise y confirme uno a uno antes de incorporarlos a su biblioteca, y SHALL permitir descartar cada uno sin dejar rastro.

#### Scenario: Confirmación del borrador

- **WHEN** una persona revisa un borrador y confirma guardarlo
- **THEN** la receta se guarda asociada a su cuenta y aparece en la biblioteca
- **AND** se pasa al siguiente borrador si quedan

#### Scenario: Descarte del borrador

- **WHEN** una persona descarta el borrador actual
- **THEN** no se guarda nada de ese borrador
- **AND** se pasa al siguiente si quedan, o a la pantalla de captura si era el único

#### Scenario: Cola de varias recetas

- **WHEN** la fuente produce más de un borrador
- **THEN** la revisión indica en qué posición está («Receta 2 de 3») y muestra un solo borrador a la vez
- **AND** guardar o descartar avanza al siguiente sin recargar la página

#### Scenario: Fin de la cola

- **WHEN** la persona guarda o descarta el último borrador
- **THEN** la revisión muestra un resumen con cuántas recetas se guardaron y cuántas se descartaron
- **AND** ofrece abrir la biblioteca o iniciar otra captura

#### Scenario: Guardado único

- **WHEN** la fuente produjo un solo borrador y se guarda
- **THEN** se abre el detalle de esa receta, como hasta ahora

## ADDED Requirements

### Requirement: Transcripción completa de vídeos largos

La extracción SHALL usar la transcripción completa del vídeo hasta un máximo procesable y MUST NOT descartar el final de un vídeo largo sin avisar. Cuando la fuente supere ese máximo, SHALL indicarlo y no presentar una receta parcial como completa.

#### Scenario: Vídeo de una hora

- **WHEN** la transcripción de un vídeo supera los 30.000 caracteres
- **THEN** el sistema procesa su contenido completo por partes y conserva las recetas del final del vídeo

#### Scenario: Fuente por encima del máximo

- **WHEN** la transcripción supera el máximo procesable configurado
- **THEN** el sistema informa de que no puede procesar el vídeo entero y no devuelve una receta silenciosamente incompleta

#### Scenario: Progreso por partes

- **WHEN** la extracción trabaja sobre varias partes
- **THEN** la pantalla indica la parte actual y el total, además de la etapa en curso

### Requirement: Unidades de extracción por capítulos o fragmentos

El sistema SHALL dividir una transcripción larga en unidades de extracción, usando los capítulos del vídeo cuando existan y, si no, fragmentos con solape que respeten los límites de frase.

#### Scenario: Vídeo con capítulos

- **WHEN** el vídeo declara capítulos utilizables
- **THEN** cada capítulo se procesa como una unidad y su título sirve de pista para la receta

#### Scenario: Vídeo sin capítulos

- **WHEN** el vídeo no declara capítulos
- **THEN** la transcripción se divide en fragmentos solapados y ninguna frase queda cortada entre dos fragmentos

#### Scenario: Vídeo corto

- **WHEN** la transcripción cabe en una sola unidad
- **THEN** se hace una única extracción, sin llamadas adicionales al proveedor

### Requirement: Fusión de fragmentos de una misma receta

Cuando una misma receta aparezca repartida en varias unidades, el sistema SHALL fusionarla en un solo borrador antes de la revisión, sin duplicar ingredientes ni pasos.

#### Scenario: Receta repartida en dos fragmentos

- **WHEN** una receta empieza en una unidad y continúa en la siguiente
- **THEN** la revisión muestra una sola ficha con todos sus ingredientes y pasos
- **AND** la referencia de paso de cada ingrediente apunta a su posición final

#### Scenario: Misma receta con títulos parecidos

- **WHEN** dos unidades devuelven la misma receta con pequeñas variaciones en el título
- **THEN** se reconocen como la misma receta y no se muestran dos fichas

#### Scenario: Recetas distintas

- **WHEN** dos unidades devuelven recetas diferentes
- **THEN** se conservan por separado, en el orden en que aparecen en la fuente

### Requirement: Varias recetas en una misma fuente

Cada unidad de extracción SHALL poder devolver ninguna, una o varias recetas, y el sistema SHALL validar cada borrador de forma independiente antes de mostrarlo.

#### Scenario: Recopilatorio de tres recetas

- **WHEN** el vídeo describe tres recetas distintas
- **THEN** la revisión presenta tres borradores independientes y permite decidir sobre cada uno

#### Scenario: Una unidad sin receta

- **WHEN** una unidad no describe ninguna receta, por ejemplo una introducción
- **THEN** no produce borrador y no interrumpe el procesamiento del resto

#### Scenario: Un borrador inválido

- **WHEN** uno de los borradores no cumple el esquema obligatorio
- **THEN** se descarta solo ese borrador y los demás siguen disponibles para revisión

### Requirement: Fallo parcial durante el procesamiento por partes

Si una parte de la fuente falla, el sistema SHALL continuar con las demás y SHALL conservar las recetas obtenidas, avisando de que parte del contenido no se pudo procesar.

#### Scenario: Una parte agota el tiempo

- **WHEN** una unidad supera el tiempo de espera y las demás terminan bien
- **THEN** se muestran las recetas obtenidas y un aviso de que parte del vídeo no se procesó

#### Scenario: Todas las partes fallan

- **WHEN** ninguna unidad produce una receta
- **THEN** el sistema muestra el error de extracción correspondiente y no deja borradores a medias
