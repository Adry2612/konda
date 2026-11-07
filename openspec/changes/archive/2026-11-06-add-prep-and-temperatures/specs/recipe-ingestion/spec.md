# Spec Delta

## ADDED Requirements

### Requirement: Detección de mise en place

La extracción SHALL detectar, cuando la fuente lo incluya de forma explícita, una lista de tareas de preparación previa y guardarla como `miseEnPlace`. MUST NOT inventar tareas, MUST NOT incluirla en los pasos numerados y SHALL dejarla nula cuando la fuente no la tenga.

#### Scenario: Fuente con preparación previa

- **WHEN** la fuente dedica un bloque explícito a preparar ingredientes antes de cocinar
- **THEN** el borrador incluye esas tareas en `miseEnPlace`
- **AND** los pasos numerados empiezan después de esa preparación

#### Scenario: Fuente sin preparación previa

- **WHEN** la fuente no describe una preparación previa
- **THEN** `miseEnPlace` queda nulo y no se rellena con los ingredientes ni con los pasos

#### Scenario: Tarea no respaldada por la fuente

- **WHEN** la fuente menciona una preparación ambigua o incompleta
- **THEN** el sistema omite esa tarea en lugar de completarla por su cuenta

### Requirement: Temperaturas de paso con procedencia

Cada paso SHALL admitir hasta tres temperaturas con valor en grados Celsius, contexto —aceite, horno, interior, agua u otro— y procedencia. Una temperatura SHALL marcarse como de la receta solo si la fuente la indica, y como sugerida solo si la técnica la requiere y la fuente no la da; MUST NOT inventarse una temperatura de la receta.

#### Scenario: Temperatura indicada en la fuente

- **WHEN** la fuente dice freír a 180 °C
- **THEN** el paso incluye una temperatura de 180 °C con contexto «aceite» y procedencia «receta»

#### Scenario: Temperatura sugerida

- **WHEN** el paso describe asar y la fuente no da temperatura
- **THEN** el sistema puede añadir una temperatura razonable con procedencia «sugerida»
- **AND** la interfaz la distingue de una temperatura de la fuente

#### Scenario: Paso sin operación térmica

- **WHEN** el paso solo mezcla, emplata o reposa sin calor
- **THEN** no se añade ninguna temperatura

#### Scenario: Valor fuera de rango

- **WHEN** una temperatura no es un número entre 0 y 350 °C
- **THEN** el resultado se rechaza o se omite antes de guardarse

### Requirement: Continuidad del mise en place y las temperaturas en el borrador

La revisión SHALL mostrar el mise en place y las temperaturas extraídas, y el guardado SHALL persistirlas sin alterarlas al cambiar otros campos del borrador.

#### Scenario: Revisión del borrador

- **WHEN** una persona revisa un borrador con mise en place o temperaturas
- **THEN** ambos datos aparecen antes de confirmar
- **AND** se mantienen al ajustar comensales, portada, utensilios u otros campos

#### Scenario: Guardado

- **WHEN** una persona guarda el borrador
- **THEN** el mise en place y las temperaturas se guardan con la receta
- **AND** las temperaturas conservan su contexto y su procedencia
