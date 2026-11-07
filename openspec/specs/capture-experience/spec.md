# capture-experience Specification

## Purpose

Define cómo se presenta la captura de una receta —modos de origen, formulario, estados y progreso— para que la primera interacción con Konda comparta el lenguaje editorial del resto de la aplicación.

## Requirements

### Requirement: Composición editorial de la captura

La vista de captura SHALL presentarse como una comanda de cocina: un titular editorial, etiquetas monoespaciadas, una regla de 1 px y una única acción principal, usando exclusivamente los tokens del tema. MUST NOT introducir colores, tipografías ni sombras nuevas.

#### Scenario: Apertura de la captura

- **WHEN** una persona abre `/recipes/new` con la clave configurada
- **THEN** ve el titular de la comanda, el selector de origen, el campo correspondiente y la acción «Extraer receta»
- **AND** la composición usa los mismos tokens y tipografías que el resto del armazón

#### Scenario: Lectura en una sola columna

- **WHEN** la ventana mide 375 px de ancho
- **THEN** la comanda se apila en una sola columna sin desbordamiento horizontal
- **AND** la acción principal sigue siendo alcanzable sin desplazar el foco fuera de la vista

### Requirement: Modos de origen con texto conservado

La comanda SHALL ofrecer dos modos de origen —vídeo y texto— con el modo activo identificable, y SHALL conservar lo escrito en cada modo al alternar entre ellos.

#### Scenario: Cambio de modo

- **WHEN** una persona escribe una URL y cambia al modo texto
- **THEN** el campo de texto aparece vacío o con su contenido previo
- **AND** al volver al modo vídeo la URL escrita sigue disponible

#### Scenario: Modo activo anunciado

- **WHEN** una persona recorre el selector con el teclado
- **THEN** el modo activo se anuncia como tal y el foco es visible
- **AND** activar el otro modo no envía el formulario

### Requirement: Escena frontal de progreso

Durante la extracción, el sistema SHALL mostrar una escena de una tabla de cortar vista de frente con un cuchillo cortando un ingrediente, acompañada de la etapa en curso, una barra de progreso y un texto `aria-live`. La escena SHALL ser decorativa y MUST NOT ser el único indicador de progreso.

#### Scenario: Inicio de la extracción

- **WHEN** la extracción comienza
- **THEN** aparece la tabla frontal con el cuchillo y el ingrediente de la primera etapa
- **AND** se muestra la etapa en curso y la barra avanza según las etapas completadas

#### Scenario: Cambio de etapa

- **WHEN** el servidor comunica una etapa nueva
- **THEN** el ingrediente de la escena cambia según esa etapa
- **AND** la etiqueta y el texto para tecnologías de asistencia se actualizan

#### Scenario: Movimiento reducido

- **WHEN** la persona prefiere movimiento reducido
- **THEN** la escena se muestra en una pose estática, sin bucle de corte ni piezas en movimiento
- **AND** la etapa, la barra y el texto siguen actualizándose

#### Scenario: Fin de la extracción

- **WHEN** llega el resultado
- **THEN** la barra se completa solo después de recibir la respuesta
- **AND** la escena deja de animarse o se sustituye por el resultado

### Requirement: Estados integrados en la comanda

La falta de clave, el duplicado, el error de extracción y el reintento SHALL presentarse dentro de la misma composición de la comanda, sin perder la entrada escrita ni mover el foco de forma inesperada.

#### Scenario: Sin clave configurada

- **WHEN** una persona sin clave abre la captura
- **THEN** la comanda muestra el aviso de clave con un enlace a Ajustes
- **AND** el formulario de captura no se muestra como si estuviera listo

#### Scenario: URL duplicada

- **WHEN** una persona introduce una URL que ya tiene guardada
- **THEN** la comanda muestra la receta existente y las opciones de abrirla o continuar
- **AND** conserva la URL introducida

#### Scenario: Error y reintento

- **WHEN** la extracción falla con un error accionable
- **THEN** el error aparece en la comanda junto a la acción siguiente
- **AND** la persona puede reintentar sin volver a escribir la fuente

### Requirement: Accesibilidad de la comanda y del progreso

Los campos SHALL tener etiqueta asociada, los estados dinámicos SHALL anunciarse y el foco SHALL permanecer visible en todo el recorrido. La escena SHALL ocultarse a tecnologías de asistencia y no SHALL duplicar la información textual.

#### Scenario: Recorrido con teclado

- **WHEN** una persona recorre la comanda con Tab
- **THEN** el foco pasa por modos, campo, acción y enlaces de estado en un orden comprensible
- **AND** cada elemento muestra un anillo de foco visible

#### Scenario: Anuncio de progreso

- **WHEN** la etapa cambia durante la extracción
- **THEN** el texto `aria-live` anuncia la etapa nueva sin repetir la escena decorativa
