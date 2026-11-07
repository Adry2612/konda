# Spec Delta

## MODIFIED Requirements

### Requirement: Normalización a una receta estructurada

La extracción SHALL producir, como mínimo, título del plato, tiempo activo de preparación y de cocción, tiempo de espera, comensales, dificultad, ingredientes con cantidad y unidad, pasos ordenados y tres datos básicos de clasificación: tipo de cocinado, tipo de comida e ingrediente principal.

#### Scenario: Extracción completa

- **WHEN** la fuente contiene información suficiente
- **THEN** el resultado incluye todos los campos obligatorios con valores utilizables
- **AND** los ingredientes sin cantidad disponible se marcan explícitamente como "al gusto" en lugar de inventar una cifra

#### Scenario: Video sin receta identificable

- **WHEN** la fuente no describe un plato ni un procedimiento culinario
- **THEN** el sistema informa de que no se pudo extraer una receta y no genera un borrador

#### Scenario: Macros y etiquetas estimadas

- **WHEN** el resultado incluye macronutrientes o datos de clasificación inferidos
- **THEN** se presentan identificados como estimaciones y no como datos medidos

## ADDED Requirements

### Requirement: Tiempo activo y tiempo de espera

La extracción SHALL separar el tiempo activo (preparación y cocción con la persona o el fuego trabajando) del tiempo de espera (marinados, reposos, fermentaciones y enfriados), y el total mostrado SHALL ser solo el activo.

#### Scenario: Receta con marinado

- **WHEN** la fuente indica un marinado de varias horas
- **THEN** esas horas se guardan como espera y no se suman al total
- **AND** la receta indica la espera como complemento del total

#### Scenario: Tiempo no indicado

- **WHEN** la fuente no menciona un tiempo
- **THEN** el valor queda sin definir y la interfaz muestra un guion, sin inventar una cifra

#### Scenario: Corrección en la revisión

- **WHEN** una persona revisa el borrador
- **THEN** ve el desglose de preparación, cocción y espera y puede corregir cada valor antes de guardar

### Requirement: Ingredientes con nombres de España

La extracción SHALL escribir los ingredientes con el vocabulario culinario de España, sustituyendo los regionalismos de otros países, y SHALL conservar el nombre original en la nota cuando cambie.

#### Scenario: Corte de carne regional

- **WHEN** la fuente nombra un «asado de tira»
- **THEN** el ingrediente se guarda con su equivalente español, costillas de ternera
- **AND** la nota conserva el nombre original

#### Scenario: Regionalismo común

- **WHEN** la fuente usa «palta», «choclo» o «frutilla»
- **THEN** el ingrediente se guarda como aguacate, maíz o fresa

#### Scenario: Nombre ya válido en España

- **WHEN** el ingrediente ya usa el nombre habitual en España
- **THEN** se guarda sin cambios y sin nota añadida

### Requirement: Comensales de la receta

Cada receta SHALL indicar para cuántas personas es. Cuando la fuente no lo diga, el sistema SHALL estimarlo y marcarlo como estimación, y la persona SHALL poder corregirlo en la revisión.

#### Scenario: Comensales en la fuente

- **WHEN** el vídeo o el texto indican las raciones
- **THEN** el borrador usa esa cifra sin marcarla como estimada

#### Scenario: Comensales no indicados

- **WHEN** la fuente no dice para cuántas personas es
- **THEN** el borrador incluye una cifra estimada marcada como tal

#### Scenario: Cifra inválida

- **WHEN** la persona introduce una cifra menor que uno
- **THEN** el sistema impide guardar y explica el valor mínimo

### Requirement: Clasificación básica de la receta

Cada receta SHALL llevar únicamente tres datos de clasificación: tipo de cocinado, tipo de comida e ingrediente principal. La extracción MUST NOT añadir etiquetas libres adicionales.

#### Scenario: Receta clasificada

- **WHEN** se extrae una receta
- **THEN** incluye su tipo de cocinado (por ejemplo horno, sartén o guiso), su tipo de comida y su ingrediente principal

#### Scenario: Etiquetas libres

- **WHEN** el modelo propone etiquetas adicionales
- **THEN** se descartan y no aparecen en la revisión ni en la receta guardada

#### Scenario: Corrección en la revisión

- **WHEN** una persona revisa el borrador
- **THEN** puede cambiar el tipo de cocinado y el ingrediente principal antes de guardar

### Requirement: Macros por 100 g con desglose

La extracción SHALL estimar los macros por 100 g del plato terminado junto con el peso total estimado, de modo que la interfaz pueda mostrarlos por 100 g, por ración o en total, siempre identificados como estimación.

#### Scenario: Valores por 100 g

- **WHEN** la extracción calcula los macros
- **THEN** devuelve calorías, proteínas, carbohidratos y grasas por 100 g y el peso total estimado

#### Scenario: Peso no estimable

- **WHEN** no hay datos para estimar el peso total
- **THEN** los macros se muestran por 100 g y las vistas por ración y total no están disponibles

#### Scenario: Cambio de vista

- **WHEN** una persona elige ver por ración o en total
- **THEN** los valores se calculan a partir del valor por 100 g, el peso total y los comensales
- **AND** se indica qué base se está mostrando
