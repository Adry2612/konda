# Spec Delta

## MODIFIED Requirements

### Requirement: Clasificación básica visible

El listado y el detalle SHALL mostrar la clasificación básica de cada receta —tipo de cocinado, momento del día, tipo de comida e ingrediente principal— y, cuando exista, el indicador de receta fit, y SHALL mantener las etiquetas como texto adicional, sin que sustituyan a la clasificación ni sean seleccionables.

#### Scenario: Receta nueva

- **WHEN** se muestra una receta guardada con la clasificación básica
- **THEN** la tarjeta y el detalle muestran esos datos y, si existen, sus etiquetas curadas como texto

#### Scenario: Receta con tipo de comida y fit

- **WHEN** una receta tiene asignado un tipo de comida (dulce, salado, repostería, salsas, panadería o bebida) y está marcada como fit
- **THEN** la tarjeta y el detalle muestran el tipo de comida y el indicador de receta fit

#### Scenario: Receta anterior con etiquetas libres

- **WHEN** una receta antigua solo tiene etiquetas libres y sin tipo de comida ni fit
- **THEN** el detalle muestra las etiquetas existentes como texto, sin inventar la clasificación

### Requirement: Filtros combinables por etiquetas

El sistema SHALL permitir filtrar por momento del día, tipo de comida (dulce, salado, repostería, salsas, panadería o bebida), tipo de plato, recetas fit y tiempo máximo de elaboración, combinando los filtros entre sí y mostrando cuáles están activos.

#### Scenario: Varios filtros a la vez

- **WHEN** una persona activa un tipo de comida y un tiempo máximo
- **THEN** el listado muestra solo las recetas que cumplen ambos criterios

#### Scenario: Filtrar recetas fit

- **WHEN** una persona activa el filtro de recetas fit
- **THEN** el listado muestra solo las recetas marcadas como fit

#### Scenario: Limpieza de filtros

- **WHEN** una persona limpia los filtros activos
- **THEN** el listado vuelve a mostrar todas sus recetas en el orden por defecto
