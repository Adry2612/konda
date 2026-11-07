# Spec Delta

## MODIFIED Requirements

### Requirement: Detalle completo de la receta

El sistema SHALL mostrar en el detalle el título, el tiempo activo y la espera, los comensales, la dificultad, los ingredientes con cantidades, los pasos numerados, la clasificación básica y los macros con su base indicada y señalados como estimación.

#### Scenario: Consulta del detalle

- **WHEN** una persona abre una receta de su biblioteca
- **THEN** ve todos los datos estructurados y un acceso directo a iniciar el Service Mode

#### Scenario: Receta inexistente o ajena

- **WHEN** una persona abre el identificador de una receta que no existe o no le pertenece
- **THEN** el sistema muestra una página de no encontrado sin filtrar datos de la receta

## ADDED Requirements

### Requirement: Tiempo y comensales en el detalle y el listado

El detalle y las tarjetas SHALL mostrar el tiempo activo como total y, cuando exista espera, indicarla aparte, y SHALL mostrar los comensales cuando se conozcan.

#### Scenario: Receta con espera

- **WHEN** una receta tiene tiempo de espera
- **THEN** el detalle muestra el total activo y la espera como un dato separado
- **AND** la tarjeta del listado muestra solo el total activo

#### Scenario: Receta anterior sin comensales

- **WHEN** una receta guardada antes del cambio no tiene comensales
- **THEN** el detalle no muestra el dato y no deja un hueco

### Requirement: Selector de base de los macros

El detalle SHALL permitir ver los macros por 100 g, por ración o en total, recordando la elección durante la sesión y indicando siempre la base mostrada.

#### Scenario: Cambio a ración

- **WHEN** una persona elige ver por ración
- **THEN** los valores se recalculan con el peso total y los comensales y la etiqueta indica «por ración»

#### Scenario: Receta anterior con macros antiguos

- **WHEN** una receta guardada antes del cambio tiene macros sin base conocida
- **THEN** se muestran como «valores originales» sin selector

#### Scenario: Vista no disponible

- **WHEN** falta el peso total o los comensales para una vista
- **THEN** esa opción aparece desactivada con una explicación breve

### Requirement: Clasificación básica visible

El listado y el detalle SHALL mostrar la clasificación básica de cada receta (tipo de cocinado, tipo de comida e ingrediente principal) en lugar de las etiquetas libres antiguas.

#### Scenario: Receta nueva

- **WHEN** se muestra una receta guardada con la clasificación básica
- **THEN** la tarjeta y el detalle muestran esos tres datos

#### Scenario: Receta anterior con etiquetas libres

- **WHEN** una receta antigua solo tiene etiquetas libres
- **THEN** el detalle muestra las etiquetas existentes sin inventar los tres datos básicos
