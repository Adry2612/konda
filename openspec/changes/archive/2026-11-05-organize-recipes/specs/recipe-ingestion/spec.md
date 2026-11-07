# Spec Delta

## ADDED Requirements

### Requirement: Clasificación por categoría en la extracción

La extracción SHALL asignar a cada receta una categoría de plato de la lista definida y SHALL permitir corregirla antes de guardar.

#### Scenario: Asignación automática

- **WHEN** se extrae una receta de un arroz
- **THEN** el borrador incluye la categoría «arroces»
- **AND** la revisión muestra la categoría seleccionada

#### Scenario: Corrección manual

- **WHEN** una persona cambia la categoría en la revisión
- **THEN** la receta se guarda con la categoría elegida

#### Scenario: Categoría desconocida

- **WHEN** el proveedor devuelve una categoría fuera de la lista o no la devuelve
- **THEN** el borrador se rechaza o se completa con «otros» según el esquema
- **AND** nunca se guarda un valor fuera del enum

### Requirement: Orden y trazabilidad de los ingredientes

La extracción SHALL devolver los ingredientes en el orden en que aparecen por primera vez en la receta, con la inicial en mayúscula y una referencia al primer paso en el que se usan.

#### Scenario: Orden de aparición

- **WHEN** el primer paso usa cebolla y el segundo añade tomate
- **THEN** la cebolla aparece antes que el tomate en la lista de ingredientes

#### Scenario: Referencia al paso

- **WHEN** un ingrediente se usa por primera vez en el paso 3
- **THEN** el borrador guarda `firstStep: 3` para ese ingrediente
- **AND** la revisión lo muestra como «Paso 3»

#### Scenario: Referencia fuera de rango

- **WHEN** el proveedor devuelve un paso mayor que el número de pasos o menor que uno
- **THEN** la referencia se descarta y el ingrediente se guarda sin paso
- **AND** el resto de la receta se guarda con normalidad

#### Scenario: Nombre en minúsculas

- **WHEN** el proveedor devuelve «tomate» o «sal fina»
- **THEN** el ingrediente se guarda como «Tomate» y «Sal fina»
- **AND** la lista no mezcla mayúsculas y minúsculas entre ingredientes

### Requirement: Revisión compacta del borrador

La revisión SHALL encabezarse con el nombre de la receta, SHALL organizarse en dos columnas cuando haya vídeo (vídeo y contenido) y SHALL colocar los ingredientes bajo los pasos en un bloque plegable cuando la lista sea larga. SHALL omitir el bloque de origen porque el vídeo ya está visible.

#### Scenario: Título de la revisión

- **WHEN** una persona llega a la revisión de un borrador
- **THEN** el encabezado de la página muestra el nombre de la receta, no el título de captura

#### Scenario: Revisión con vídeo

- **WHEN** el borrador proviene de un vídeo
- **THEN** la composición usa dos columnas en pantallas anchas: el vídeo y el contenido de la receta

#### Scenario: Ingredientes largos

- **WHEN** el borrador tiene más ingredientes de los que caben cómodamente
- **THEN** la lista de ingredientes aparece en un bloque plegable bajo los pasos, cerrado por defecto o con la lista resumida

#### Scenario: Sin origen

- **WHEN** se muestra la revisión
- **THEN** no aparece el bloque de origen con la URL del vídeo

### Requirement: Macros estimados a partir de los ingredientes

La extracción SHALL calcular macros estimados a partir de los ingredientes cuando la fuente no los proporcione, y SHALL marcarlos siempre como estimación.

#### Scenario: Fuente sin macros

- **WHEN** el vídeo o el texto no indican macronutrientes
- **THEN** el borrador incluye una estimación de calorías, proteínas, carbohidratos y grasas a partir de los ingredientes
- **AND** los valores se identifican como estimados

#### Scenario: Ingredientes insuficientes

- **WHEN** no hay cantidades suficientes para estimar un valor
- **THEN** ese valor se muestra como no disponible, sin inventar una cifra
- **AND** la receta se puede guardar igualmente
