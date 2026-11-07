# recipe-tips Specification

## Purpose

Añade a cada receta un pequeño conjunto de consejos prácticos de elaboración que ayudan a cocinarla mejor sin convertirlos en pasos ni en datos inventados sobre los ingredientes.

## Requirements

### Requirement: Generación de consejos durante la extracción

La extracción SHALL generar entre tres y cinco consejos breves por receta, centrados en técnica, errores frecuentes, punto de cocción, conservación o servicio. MUST NOT inventar ingredientes, cantidades, tiempos ni temperaturas que la fuente no permita deducir, y MUST NOT presentar un consejo como paso obligatorio.

#### Scenario: Receta con consejos

- **WHEN** se extrae una receta con información suficiente
- **THEN** el borrador incluye entre tres y cinco consejos breves y accionables

#### Scenario: Fuente sin información suficiente

- **WHEN** la fuente no permite deducir consejos útiles
- **THEN** la receta se extrae con una lista de consejos vacía
- **AND** no se rellenan con frases genéricas

### Requirement: Persistencia de los consejos

El sistema SHALL guardar los consejos junto con la receta confirmada y SHALL conservarlos al cambiar comensales, macros u otros campos del borrador. Las recetas guardadas antes de este cambio MUST NOT mostrar un bloque de consejos vacío.

#### Scenario: Consejos guardados

- **WHEN** una persona confirma una receta con consejos
- **THEN** los consejos quedan asociados a esa receta y siguen disponibles al reabrirla

#### Scenario: Receta anterior sin consejos

- **WHEN** una persona abre una receta guardada antes de este cambio
- **THEN** el detalle no muestra el bloque de consejos ni deja un hueco

### Requirement: Consejos en la revisión

La revisión del borrador SHALL mostrar los consejos en un bloque propio bajo los pasos, con una etiqueta visible que los identifique como consejos y no como pasos numerados. Cuando no haya consejos, el bloque MUST NOT aparecer.

#### Scenario: Revisión con consejos

- **WHEN** una persona revisa un borrador que trae consejos
- **THEN** los ve bajo los pasos en un bloque diferenciado
- **AND** la numeración de los pasos no cambia

#### Scenario: Revisión sin consejos

- **WHEN** el borrador no trae consejos
- **THEN** la revisión no muestra el bloque ni un hueco vacío

### Requirement: Consejos en el detalle de la receta

El detalle de la receta SHALL mostrar los consejos en el bloque carmesí definido para los consejos en `interface-foundation`, bajo los pasos y antes del bloque de maridaje, sin interferir con la lectura de los pasos.

#### Scenario: Detalle con consejos

- **WHEN** una persona abre una receta con consejos
- **THEN** ve el bloque de consejos después de los pasos y antes de «Para acompañar»
- **AND** cada consejo se lee como una recomendación independiente

#### Scenario: Detalle sin consejos

- **WHEN** una receta no tiene consejos
- **THEN** el bloque no se muestra y el maridaje sube sin dejar un espacio reservado

### Requirement: Los consejos no bloquean el guardado

Si la generación de consejos falla o devuelve un resultado inválido, el sistema SHALL guardar la receta sin consejos y MUST NOT impedir la revisión ni la confirmación por ese motivo.

#### Scenario: Fallo al generar consejos

- **WHEN** el proveedor de IA falla solo en la parte de consejos
- **THEN** la receta se guarda con el resto de sus datos
- **AND** el detalle se muestra sin bloque de consejos
