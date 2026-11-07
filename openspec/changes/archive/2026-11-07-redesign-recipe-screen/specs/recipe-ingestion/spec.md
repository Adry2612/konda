# Spec Delta

## MODIFIED Requirements

### Requirement: Tiempo activo y tiempo de espera

La extracción SHALL separar el tiempo activo (preparación y cocción con la persona o el fuego trabajando) del tiempo de espera (marinados, reposos, fermentaciones y enfriados), y el total mostrado SHALL ser solo el activo. Los tiempos son fijos: la revisión y el detalle los muestran, pero no permiten editarlos. La interfaz SHALL mostrarlos como «10 min» por debajo de una hora y como «1h 20min» a partir de una hora.

#### Scenario: Receta con marinado

- **WHEN** la fuente indica un marinado de varias horas
- **THEN** esas horas se guardan como espera y no se suman al total
- **AND** la receta indica la espera como complemento del total

#### Scenario: Tiempo no indicado

- **WHEN** la fuente no menciona un tiempo
- **THEN** el valor queda sin definir y la interfaz muestra un guion, sin inventar una cifra

#### Scenario: Formato del tiempo

- **WHEN** la interfaz muestra un tiempo activo, de preparación, de cocción, de espera o de un paso
- **THEN** usa «10 min» para menos de una hora y «1h 20min» a partir de una hora

#### Scenario: Corrección en la revisión

- **WHEN** una persona revisa el borrador
- **THEN** ve el desglose de preparación, cocción y espera y comprueba cada valor, pero no puede modificarlo

### Requirement: Clasificación básica de la receta

Cada receta SHALL llevar tres datos de clasificación: tipo de cocinado, tipo de comida e ingrediente principal. Además, MAY incluir hasta cuatro etiquetas curadas conforme al requisito de etiquetas. La revisión y el detalle SHALL mostrar la clasificación como texto, sin controles para cambiarla.

#### Scenario: Receta clasificada

- **WHEN** se extrae una receta
- **THEN** incluye su tipo de cocinado (por ejemplo horno, sartén o guiso), su tipo de comida y su ingrediente principal

#### Scenario: Corrección en la revisión

- **WHEN** una persona revisa el borrador
- **THEN** ve el tipo de cocinado, el tipo de comida y el ingrediente principal como texto y no puede cambiarlos antes de guardar

#### Scenario: Etiquetas libres

- **WHEN** el modelo propone etiquetas fuera de la lista cerrada
- **THEN** se descartan y no aparecen en la revisión ni en la receta guardada

### Requirement: Comensales de la receta

Cada receta SHALL indicar para cuántas personas es. Cuando la fuente no lo diga, el sistema SHALL estimarlo y marcarlo como estimación. La revisión SHALL ajustar los comensales con botones − y +, sin campo de texto, entre 1 y 50.

#### Scenario: Comensales en la fuente

- **WHEN** el vídeo o el texto indican las raciones
- **THEN** el borrador usa esa cifra sin marcarla como estimada

#### Scenario: Comensales no indicados

- **WHEN** la fuente no dice para cuántas personas es
- **THEN** el borrador incluye una cifra estimada marcada como tal

#### Scenario: Cifra inválida

- **WHEN** la persona intenta bajar de un comensal o superar el máximo permitido
- **THEN** el botón correspondiente aparece desactivado y el valor se mantiene en el límite

### Requirement: Revisión compacta del borrador

La revisión SHALL encabezarse con el nombre de la receta y SHALL usar la misma composición que el detalle: vídeo grande, fijo a la izquierda y centrado en vertical en escritorio, y cabecera y secciones en la columna derecha. SHALL mostrar la misma barra de tiempo, raciones y dificultad, y SHALL ordenar los ingredientes antes que los pasos y los macros al final. Cuando la lista de ingredientes sea larga, mostrará los primeros ocho y un botón «Mostrar todos» que desplegará el resto, en lugar de un bloque plegable. La acción principal SHALL ser «Guardar receta» y la secundaria «Descartar»; el resto de la pantalla coincide con el detalle. SHALL omitir el bloque de origen porque el vídeo ya está visible.

#### Scenario: Título de la revisión

- **WHEN** una persona llega a la revisión de un borrador
- **THEN** el encabezado de la página muestra el nombre de la receta, no el título de captura

#### Scenario: Revisión con vídeo

- **WHEN** el borrador proviene de un vídeo y la pantalla es ancha
- **THEN** el vídeo se muestra grande, fijo a la izquierda y centrado en vertical en el área bajo la cabecera, y todo lo demás hace scroll en la columna derecha, igual que en el detalle

#### Scenario: Acciones de la revisión

- **WHEN** una persona revisa un borrador
- **THEN** la cabecera ofrece «Guardar receta» y «Descartar» en lugar de las acciones del detalle

#### Scenario: Revisión sin vídeo

- **WHEN** el borrador proviene de un texto
- **THEN** la pantalla usa una sola columna, como el detalle sin vídeo

#### Scenario: Ingredientes antes que pasos

- **WHEN** se muestra la revisión
- **THEN** la lista de ingredientes aparece antes que los pasos y los macros después

#### Scenario: Ingredientes largos

- **WHEN** el borrador tiene más ingredientes de los que caben cómodamente
- **THEN** se muestran los primeros ocho y un botón «Mostrar todos» que despliega el resto
- **AND** el botón anuncia si la lista está expandida o contraída

#### Scenario: Sin origen

- **WHEN** se muestra la revisión
- **THEN** no aparece el bloque de origen con la URL del vídeo

## ADDED Requirements

### Requirement: Etiquetas curadas y no seleccionables

La extracción SHALL devolver como máximo cuatro etiquetas de una lista cerrada de etiquetas relevantes y SHALL descartar cualquier otra. La revisión y el detalle SHALL mostrarlas como texto, sin controles para seleccionarlas ni usarlas como filtro.

#### Scenario: Etiquetas relevantes

- **WHEN** una receta cumple alguna de las etiquetas de la lista cerrada, como rápida, económica, vegetariana o sin gluten
- **THEN** el borrador incluye esas etiquetas, hasta un máximo de cuatro

#### Scenario: Etiquetas sin importancia

- **WHEN** el modelo propone etiquetas fuera de la lista, como «cena» o «rico»
- **THEN** se descartan y no aparecen en la revisión ni en la receta guardada

#### Scenario: Límite de etiquetas

- **WHEN** el modelo devuelve más de cuatro etiquetas válidas
- **THEN** se conservan como máximo cuatro y se descartan las sobrantes

#### Scenario: Sin selección

- **WHEN** una persona ve las etiquetas en la revisión o en el detalle
- **THEN** son texto informativo, sin botones, enlaces ni forma de añadirlas o quitarlas

### Requirement: Utensilios necesarios en la extracción

La extracción SHALL incluir la lista de utensilios y herramientas necesarios para cocinar la receta, con nombres de España y sin repeticiones, y la revisión SHALL mostrarlos antes de guardar.

#### Scenario: Utensilios identificados

- **WHEN** la fuente menciona o implica herramientas como una sartén, una batidora o el horno
- **THEN** el borrador incluye esos utensilios con su nombre habitual en España

#### Scenario: Sin utensilios claros

- **WHEN** la fuente no permite identificar ningún utensilio
- **THEN** el borrador no incluye utensilios y la receta se puede guardar igualmente

#### Scenario: Utensilios duplicados

- **WHEN** el modelo devuelve el mismo utensilio con variantes de escritura
- **THEN** se muestra una sola vez

#### Scenario: Revisión

- **WHEN** una persona revisa el borrador
- **THEN** ve la lista de utensilios y puede quitar los que no necesite antes de guardar

### Requirement: Ingredientes en español y coherentes con la receta

La extracción SHALL traducir al español de España los nombres de ingredientes y utensilios aunque la fuente esté en otro idioma, SHALL incluir solo los ingredientes que se usan en la receta y SHALL extraer la cantidad y la unidad siempre que la fuente las indique, incluso si están dichas en voz alta. «Al gusto» SHALL reservarse para sal, pimienta y especias sin cantidad.

#### Scenario: Fuente en otro idioma

- **WHEN** la fuente está en inglés u otro idioma
- **THEN** los ingredientes aparecen con su nombre habitual en España, no en el idioma original

#### Scenario: Cantidad hablada

- **WHEN** la fuente dice «dos cucharadas de aceite» o «500 gramos de harina»
- **THEN** el ingrediente guarda quantity 2 con unit «cucharada» o quantity 500 con unit «g»

#### Scenario: Lista coherente

- **WHEN** se extrae la receta
- **THEN** solo aparecen los ingredientes que se usan en los pasos, con nombres concretos y sin relleno

#### Scenario: Al gusto

- **WHEN** la fuente no da cantidad de sal, pimienta o una especia
- **THEN** se marca «al gusto» sin inventar una cifra
