# Spec Delta

## MODIFIED Requirements

### Requirement: Clasificación básica visible

El listado y el detalle SHALL mostrar la clasificación básica de cada receta (tipo de cocinado, tipo de comida e ingrediente principal) y SHALL mantener las etiquetas como texto adicional, sin que sustituyan a la clasificación ni sean seleccionables.

#### Scenario: Receta nueva

- **WHEN** se muestra una receta guardada con la clasificación básica
- **THEN** la tarjeta y el detalle muestran esos tres datos y, si existen, sus etiquetas curadas como texto

#### Scenario: Receta anterior con etiquetas libres

- **WHEN** una receta antigua solo tiene etiquetas libres
- **THEN** el detalle muestra las etiquetas existentes como texto, sin inventar los tres datos básicos

## ADDED Requirements

### Requirement: Composición de la pantalla de receta

La pantalla de receta SHALL organizarse en dos columnas en escritorio cuando la receta tenga vídeo: una columna izquierda ancha con el vídeo a tamaño grande, fijo y centrado en vertical en el área bajo la cabecera, y una columna derecha con el contenido que hace scroll. Sin vídeo, el contenido ocupa una sola columna.

#### Scenario: Receta con vídeo en escritorio

- **WHEN** una persona abre una receta con vídeo en una pantalla ancha
- **THEN** el vídeo se muestra grande y centrado en vertical en la columna izquierda, y el contenido ocupa la columna derecha

#### Scenario: Desplazamiento

- **WHEN** una persona se desplaza por la receta
- **THEN** el vídeo permanece fijo y centrado verticalmente en el área bajo la cabecera, mientras todo lo demás hace scroll

#### Scenario: Receta sin vídeo

- **WHEN** la receta no tiene vídeo
- **THEN** el contenido ocupa una sola columna y no queda una columna vacía

#### Scenario: Short vertical

- **WHEN** el vídeo es un Short
- **THEN** se muestra en proporción vertical en la columna izquierda, con una altura máxima que deja sitio al contenido

#### Scenario: Pantalla estrecha

- **WHEN** la ventana es estrecha
- **THEN** el vídeo se muestra a ancho completo después de la cabecera, sin quedarse fijo, y el contenido ocupa una sola columna

### Requirement: Orden del contenido de la receta

La pantalla SHALL mostrar primero la descripción y la barra de resumen, después los ingredientes, los utensilios y los pasos, y SHALL dejar los macros al final del contenido de la receta; el origen se muestra después.

#### Scenario: Orden de lectura

- **WHEN** una persona recorre la receta de arriba abajo
- **THEN** encuentra los ingredientes antes que los pasos y los macros después de los pasos

#### Scenario: Receta con utensilios

- **WHEN** la receta incluye utensilios
- **THEN** la lista de utensilios aparece después de los ingredientes y antes de los pasos

#### Scenario: Receta sin utensilios

- **WHEN** la receta no tiene utensilios
- **THEN** los pasos siguen a los ingredientes sin dejar una sección vacía

### Requirement: Barra de tiempo, raciones y dificultad

Bajo la descripción, la pantalla SHALL mostrar una barra de tres columnas con el tiempo activo, el selector de raciones y la dificultad. El tiempo SHALL ser de solo lectura, SHALL permitir consultar el desglose de preparación, cocción y espera y SHALL formatearse como «10 min» por debajo de una hora y como «1h 20min» a partir de una hora.

#### Scenario: Barra en escritorio

- **WHEN** se muestra una receta en una pantalla ancha
- **THEN** la barra presenta el tiempo activo a la izquierda, las raciones en el centro y la dificultad a la derecha

#### Scenario: Formato del tiempo

- **WHEN** la barra, el desglose o un paso muestran una duración
- **THEN** usan «10 min» para menos de una hora y «1h 20min» a partir de una hora

#### Scenario: Desglose del tiempo

- **WHEN** una persona abre el desglose del tiempo
- **THEN** ve los minutos de preparación, cocción y espera, sin poder modificarlos

#### Scenario: Tiempo no indicado

- **WHEN** la receta no tiene ningún tiempo definido
- **THEN** el bloque de tiempo muestra un guion y no inventa una cifra

#### Scenario: Cambio de raciones

- **WHEN** una persona pulsa − o + en el selector de raciones
- **THEN** las cantidades de los ingredientes se recalculan y la barra indica las raciones elegidas

#### Scenario: Barra en móvil

- **WHEN** la pantalla es estrecha
- **THEN** las tres columnas siguen siendo legibles y el selector conserva objetivos táctiles de al menos 44 px

### Requirement: Acciones junto al título

La cabecera SHALL mostrar el título a la izquierda y las acciones de iniciar el Service Mode y eliminar la receta a la derecha, en la misma fila y separadas, y SHALL pasar las acciones bajo el título cuando no haya espacio.

#### Scenario: Cabecera en escritorio

- **WHEN** se muestra la cabecera en una pantalla ancha
- **THEN** el título está a la izquierda y los botones de iniciar y eliminar a la derecha

#### Scenario: Título largo

- **WHEN** el título ocupa varias líneas
- **THEN** los botones se mantienen alineados a la derecha sin desbordar

#### Scenario: Pantalla estrecha

- **WHEN** la ventana es estrecha
- **THEN** los botones pasan debajo del título y siguen siendo accesibles con el teclado y con el dedo

#### Scenario: Eliminación

- **WHEN** una persona pulsa eliminar
- **THEN** se mantiene la confirmación explícita previa al borrado

### Requirement: Selector de comensales con escalado

El detalle SHALL ofrecer un selector con botones para aumentar y disminuir los comensales, partiendo de los de la receta, y SHALL recalcular proporcionalmente las cantidades de los ingredientes sin modificar la receta guardada.

#### Scenario: Aumentar comensales

- **WHEN** una persona duplica los comensales
- **THEN** las cantidades de los ingredientes se duplican y se indica que están ajustadas

#### Scenario: Ingrediente sin cantidad

- **WHEN** un ingrediente no tiene cantidad, por ejemplo «al gusto»
- **THEN** se muestra igual que en la receta original

#### Scenario: Límites

- **WHEN** la persona intenta bajar de un comensal o superar el máximo permitido
- **THEN** el control no cambia el valor y el botón correspondiente aparece desactivado

#### Scenario: Volver al original

- **WHEN** la persona vuelve a los comensales de la receta
- **THEN** las cantidades coinciden con las originales y desaparece el indicador de ajuste

#### Scenario: Receta sin comensales conocidos

- **WHEN** una receta guardada antes del cambio no tiene comensales
- **THEN** el selector aparece desactivado con una explicación y las cantidades se muestran sin escalar

#### Scenario: Cambio no persistente

- **WHEN** la persona recarga o abre la receta más tarde
- **THEN** la receta guardada conserva sus comensales originales

### Requirement: Cantidades escaladas legibles

Las cantidades escaladas SHALL redondearse a valores prácticos según su unidad y SHALL cambiar de unidad cuando resulte más legible, sin mostrar decimales excesivos.

#### Scenario: Cambio de unidad

- **WHEN** el escalado produce 1500 g
- **THEN** se muestra 1,5 kg

#### Scenario: Unidades contables

- **WHEN** el escalado de huevos o dientes de ajo da un valor fraccionario
- **THEN** se redondea a la mitad más cercana y se muestra con fracción legible

#### Scenario: Cucharadas y medidas pequeñas

- **WHEN** el escalado da una fracción de cucharada o de cucharadita
- **THEN** se muestra con fracciones habituales como 1/2 o 1/4

#### Scenario: Ajuste de condimentos

- **WHEN** los comensales se multiplican por dos o más
- **THEN** una indicación recuerda ajustar al gusto la sal y las especias

### Requirement: Etiquetas curadas visibles y no interactivas

El listado y el detalle SHALL mostrar las etiquetas curadas de cada receta como texto o insignias, sin que se puedan seleccionar, pulsar ni usar como filtro.

#### Scenario: Receta con etiquetas

- **WHEN** una receta tiene etiquetas curadas
- **THEN** la tarjeta y el detalle las muestran como texto, sin enlaces ni botones

#### Scenario: Receta sin etiquetas

- **WHEN** una receta no tiene etiquetas
- **THEN** no se muestra un hueco ni un control vacío

#### Scenario: Receta anterior con etiquetas libres

- **WHEN** una receta guardada antes del cambio tiene etiquetas antiguas
- **THEN** se muestran como texto y siguen sin ser seleccionables

### Requirement: Utensilios en el detalle

El detalle SHALL mostrar los utensilios y herramientas necesarios para cocinar la receta, y SHALL omitir la sección cuando la receta no los tenga.

#### Scenario: Receta con utensilios

- **WHEN** la receta incluye utensilios
- **THEN** el detalle los muestra como lista legible antes de los pasos

#### Scenario: Receta anterior sin utensilios

- **WHEN** la receta se guardó sin utensilios
- **THEN** el detalle no muestra la sección ni deja un hueco

### Requirement: Información nutricional

El detalle y la revisión SHALL mostrar las calorías, las proteínas, los carbohidratos y las grasas con sus nombres completos. La información adicional —las bases por 100 g, por ración y total, el peso total estimado y las notas— SHALL estar plegada tras un control desplegable.

#### Scenario: Macros visibles

- **WHEN** una persona llega a la sección de macros
- **THEN** ve «Información nutricional» y los cuatro macros con sus nombres completos, sin abreviaturas P, C y G

#### Scenario: Información adicional plegada

- **WHEN** la persona no ha abierto la información adicional
- **THEN** los selectores de base, el peso total y las notas no ocupan espacio

#### Scenario: Información adicional abierta

- **WHEN** la persona abre la información adicional
- **THEN** ve las bases por 100 g, por ración y total, el peso total estimado y la nota de la base elegida
