# recipe-library Specification

## Purpose
Es la memoria culinaria de cada persona: conserva las recetas extraídas y permite encontrarlas, filtrarlas y consultarlas cuando toca cocinar.

## Requirements

### Requirement: Persistencia de recetas por usuario

El sistema SHALL guardar cada receta confirmada en la cuenta de quien la creó, conservando su estructura completa, sus etiquetas y su URL de origen cuando exista.

#### Scenario: Receta guardada disponible después

- **WHEN** una persona vuelve a la aplicación tras cerrar sesión o cambiar de dispositivo
- **THEN** sus recetas siguen disponibles con el mismo contenido y etiquetas

#### Scenario: Receta con origen de texto

- **WHEN** una receta se creó a partir de texto pegado
- **THEN** se guarda sin URL de origen y el detalle no muestra un enlace de vídeo

### Requirement: Listado tipo Menu Board

El sistema SHALL presentar las recetas guardadas como tarjetas con título, tiempo total, dificultad y etiquetas principales, ordenadas por fecha de incorporación descendente.

#### Scenario: Biblioteca con recetas

- **WHEN** una persona con recetas abre la biblioteca
- **THEN** ve sus tarjetas con los datos resumidos y puede abrir cualquiera de ellas

#### Scenario: Biblioteca vacía

- **WHEN** una persona sin recetas abre la biblioteca
- **THEN** ve un estado vacío que explica cómo añadir la primera receta y enlaza a la captura

### Requirement: Búsqueda por texto

El sistema SHALL permitir buscar recetas por coincidencia en el título y en los nombres de ingredientes, sin distinguir mayúsculas ni acentos.

#### Scenario: Coincidencia en el título

- **WHEN** una persona escribe parte del título de una receta
- **THEN** el listado se reduce a las recetas cuyo título coincide

#### Scenario: Coincidencia en ingredientes

- **WHEN** una persona busca un ingrediente que aparece en varias recetas
- **THEN** el listado incluye esas recetas aunque el ingrediente no esté en el título

#### Scenario: Sin resultados

- **WHEN** la búsqueda no coincide con ninguna receta
- **THEN** el sistema lo indica y ofrece limpiar la búsqueda

### Requirement: Filtros combinables por etiquetas

El sistema SHALL permitir filtrar por tipo de comida, tipo de plato y tiempo máximo de elaboración, combinando los filtros entre sí y mostrando cuáles están activos.

#### Scenario: Varios filtros a la vez

- **WHEN** una persona activa un tipo de comida y un tiempo máximo
- **THEN** el listado muestra solo las recetas que cumplen ambos criterios

#### Scenario: Limpieza de filtros

- **WHEN** una persona limpia los filtros activos
- **THEN** el listado vuelve a mostrar todas sus recetas en el orden por defecto

### Requirement: Detalle completo de la receta

El sistema SHALL mostrar en el detalle el título, el tiempo activo y la espera, los comensales, la dificultad, los ingredientes con cantidades, los pasos numerados, la clasificación básica y los macros con su base indicada y señalados como estimación.

#### Scenario: Consulta del detalle

- **WHEN** una persona abre una receta de su biblioteca
- **THEN** ve todos los datos estructurados y un acceso directo a iniciar el Service Mode

#### Scenario: Receta inexistente o ajena

- **WHEN** una persona abre el identificador de una receta que no existe o no le pertenece
- **THEN** el sistema muestra una página de no encontrado sin filtrar datos de la receta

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

El listado y el detalle SHALL mostrar la clasificación básica de cada receta (tipo de cocinado, tipo de comida e ingrediente principal) y SHALL mantener las etiquetas como texto adicional, sin que sustituyan a la clasificación ni sean seleccionables.

#### Scenario: Receta nueva

- **WHEN** se muestra una receta guardada con la clasificación básica
- **THEN** la tarjeta y el detalle muestran esos tres datos y, si existen, sus etiquetas curadas como texto

#### Scenario: Receta anterior con etiquetas libres

- **WHEN** una receta antigua solo tiene etiquetas libres
- **THEN** el detalle muestra las etiquetas existentes como texto, sin inventar los tres datos básicos

### Requirement: Eliminación de recetas

El sistema SHALL permitir eliminar una receta propia previa confirmación explícita y MUST excluirla de la biblioteca y de las sugerencias de despensa de inmediato.

#### Scenario: Eliminación confirmada

- **WHEN** una persona confirma la eliminación de una receta
- **THEN** la receta desaparece de su biblioteca y deja de aparecer en las sugerencias

#### Scenario: Eliminación cancelada

- **WHEN** una persona abre la confirmación y cancela
- **THEN** la receta permanece intacta

### Requirement: Recetario por categoría de plato

La biblioteca SHALL clasificar cada receta en una categoría de plato y SHALL permitir filtrar por ella. La página de inicio SHALL mostrar las recetas como una lista plana ordenada por fecha de incorporación, sin agrupar por categoría; la exploración agrupada corresponde a la página de recetario.

#### Scenario: Biblioteca sin filtros

- **WHEN** una persona abre la página de inicio sin búsqueda ni filtros
- **THEN** las recetas aparecen en una lista plana ordenada de más reciente a más antigua
- **AND** no se muestran encabezados de categoría ni secciones agrupadas

#### Scenario: Filtro por categoría

- **WHEN** una persona elige una categoría en el filtro de la biblioteca
- **THEN** solo se muestran las recetas de esa categoría en una cuadrícula plana

#### Scenario: Búsqueda con categorías

- **WHEN** una persona busca por título o ingrediente
- **THEN** los resultados se muestran sin agrupar y respetan la categoría si además está filtrada

#### Scenario: Categoría sin recetas

- **WHEN** el filtro de categoría no devuelve resultados
- **THEN** se muestra el estado de «sin resultados» con la opción de limpiar filtros

### Requirement: Paso de uso de cada ingrediente

El detalle de la receta SHALL indicar, para cada ingrediente con referencia disponible, el primer paso en el que se usa, y SHALL mostrar los ingredientes en el orden en que aparecen en la receta.

#### Scenario: Ingrediente con paso

- **WHEN** un ingrediente tiene asociado un primer paso
- **THEN** el detalle muestra «Paso N» junto al ingrediente

#### Scenario: Ingrediente sin paso

- **WHEN** un ingrediente no tiene paso asociado, por ejemplo en recetas anteriores al cambio
- **THEN** el detalle lo muestra sin la referencia y sin huecos ni marcadores vacíos

#### Scenario: Orden de los ingredientes

- **WHEN** se muestra la lista de ingredientes
- **THEN** aparece en el orden guardado, que corresponde al orden de aparición en los pasos

### Requirement: Reproducción del vídeo de origen

La pantalla de una receta SHALL permitir reproducir el vídeo del que se extrajo, cuando exista, sin salir de la aplicación, y SHALL ofrecer el enlace externo como alternativa. Para TikTok e Instagram SHALL reproducir el archivo público con un reproductor nativo, con el mismo formato vertical que los Shorts, y SHALL usar el embed oficial de YouTube cuando corresponda. Cuando la receta no tenga vídeo pero sí portada, SHALL mostrar la portada en el mismo espacio reservado al reproductor, sin controles ni enlace externo.

#### Scenario: Receta de YouTube

- **WHEN** una persona abre una receta cuyo origen es un vídeo de YouTube
- **THEN** la pantalla muestra un reproductor integrado con el vídeo correspondiente
- **AND** mantiene un enlace para abrirlo en YouTube

#### Scenario: Receta de TikTok

- **WHEN** una persona abre una receta cuyo origen es un vídeo de TikTok
- **THEN** la pantalla reproduce el vídeo con un reproductor nativo en formato vertical, sin la interfaz del embed de TikTok
- **AND** mantiene un enlace para abrirlo en TikTok

#### Scenario: Receta de Instagram

- **WHEN** una persona abre una receta cuyo origen es una publicación o un reel de Instagram
- **THEN** la pantalla reproduce el vídeo con un reproductor nativo en formato vertical, sin la tarjeta de perfil, likes y pie del embed
- **AND** mantiene un enlace para abrirlo en Instagram

#### Scenario: Receta sin vídeo con portada

- **WHEN** una persona abre una receta sin vídeo de origen pero con portada
- **THEN** la pantalla muestra la portada en el espacio que ocuparía el reproductor
- **AND** no muestra controles de reproducción ni un enlace externo de vídeo

#### Scenario: Reproductor social no disponible

- **WHEN** el archivo de TikTok o Instagram no se puede resolver o cargar
- **THEN** la pantalla no muestra un reproductor roto y conserva el enlace externo al vídeo

#### Scenario: Embed no disponible

- **WHEN** la plataforma no permite construir un embed para la URL guardada
- **THEN** la pantalla no muestra un reproductor roto y conserva el enlace externo al vídeo

#### Scenario: Vídeo de Instagram no disponible

- **WHEN** el archivo del vídeo de Instagram no se puede resolver o cargar
- **THEN** la pantalla no muestra un reproductor roto y conserva el enlace externo al vídeo

#### Scenario: Formato vertical unificado

- **WHEN** el vídeo de origen es vertical
- **THEN** los Shorts, los vídeos de TikTok y los de Instagram usan el mismo contenedor 9:16
- **AND** los vídeos horizontales usan 16:9

#### Scenario: Controles del reproductor social

- **WHEN** se muestra un reproductor nativo de TikTok o Instagram
- **THEN** ofrece play/pausa central, progreso, tiempo, silencio, velocidad de reproducción, pantalla completa y enlace externo con controles accesibles
- **AND** los controles se ocultan mientras el vídeo se reproduce y aparecen al pasar el ratón, al enfocar o al pausar
- **AND** la miniatura de la receta se usa como póster mientras carga el vídeo

#### Scenario: Receta de texto

- **WHEN** una persona abre una receta que se capturó como texto
- **THEN** la pantalla no muestra reproductor y conserva la indicación de que el origen es texto

#### Scenario: URL de origen no reconocible

- **WHEN** la URL guardada no permite derivar un identificador de vídeo
- **THEN** la pantalla no muestra un reproductor roto y mantiene el enlace externo

#### Scenario: Privacidad del reproductor

- **WHEN** se muestra el reproductor
- **THEN** YouTube usa el dominio sin cookies y TikTok e Instagram reproducen el archivo público servido por la plataforma
- **AND** el reproductor se identifica con un título accesible

### Requirement: Miniatura del vídeo en el listado

Las tarjetas de la biblioteca SHALL mostrar la miniatura del vídeo de origen o, cuando no haya vídeo, la portada de la receta. SHALL mantener una presentación íntegra cuando no haya ninguna de las dos.

#### Scenario: Receta con vídeo

- **WHEN** la biblioteca muestra una receta extraída de un vídeo de YouTube
- **THEN** la tarjeta incluye la miniatura del vídeo con un texto alternativo que nombra la receta

#### Scenario: Receta de TikTok o Instagram

- **WHEN** la biblioteca muestra una receta extraída de TikTok o Instagram
- **THEN** la tarjeta incluye la miniatura de la fuente con un texto alternativo que nombra la receta

#### Scenario: Receta con portada importada

- **WHEN** la biblioteca muestra una receta sin vídeo que tiene portada
- **THEN** la tarjeta incluye la portada con un texto alternativo que nombra la receta

#### Scenario: Receta de texto

- **WHEN** la biblioteca muestra una receta que no tiene vídeo ni portada
- **THEN** la tarjeta se muestra sin hueco de imagen y conserva título, tiempo y etiquetas

#### Scenario: Miniatura no disponible

- **WHEN** la imagen del vídeo o la portada no se puede cargar
- **THEN** la tarjeta no muestra un icono de imagen rota y sigue siendo legible

### Requirement: Mise en place al inicio del detalle

El detalle de la receta SHALL mostrar el mise en place, cuando exista, en un bloque propio antes de los ingredientes y de los pasos, con una etiqueta visible y sin numerarlo ni contarlo como paso.

#### Scenario: Receta con mise en place

- **WHEN** una persona abre una receta con mise en place
- **THEN** ve el bloque «Mise en place» antes de los ingredientes
- **AND** cada tarea aparece como elemento de preparación, no como paso numerado

#### Scenario: Receta sin mise en place

- **WHEN** la receta no tiene mise en place
- **THEN** el bloque no se muestra y no queda un hueco vacío

#### Scenario: Numeración de los pasos

- **WHEN** la receta tiene mise en place y tres pasos
- **THEN** los pasos se numeran del 1 al 3
- **AND** el mise en place no altera esa numeración

### Requirement: Temperaturas en los pasos del detalle

El detalle SHALL mostrar bajo cada paso sus temperaturas con el contexto y la procedencia, en grados Celsius y, en inglés, también en Fahrenheit. Las temperaturas sugeridas SHALL llevar una insignia visible.

#### Scenario: Paso con temperatura de la receta

- **WHEN** un paso tiene una temperatura con procedencia «receta»
- **THEN** se muestra el valor y el contexto sin insignia de sugerencia

#### Scenario: Paso con temperatura sugerida

- **WHEN** un paso tiene una temperatura con procedencia «sugerida»
- **THEN** se muestra el valor, el contexto y una insignia «Sugerida»

#### Scenario: Interfaz en inglés

- **WHEN** la interfaz está en inglés y el paso indica 180 °C
- **THEN** se muestran 180 °C y su equivalente en °F

#### Scenario: Paso sin temperatura

- **WHEN** un paso no tiene temperaturas
- **THEN** no se añade ninguna fila ni hueco

### Requirement: Bloque de maridaje en el detalle

El detalle de la receta SHALL incluir un bloque «Para acompañar» después de los pasos y los macros, con las recomendaciones guardadas o la acción de generarlas, sin impedir la lectura ni el resto de acciones de la receta.

#### Scenario: Recomendaciones existentes

- **WHEN** una persona abre una receta con recomendaciones guardadas
- **THEN** el bloque las muestra sin pedir la clave de nuevo

#### Scenario: Sin recomendaciones

- **WHEN** una receta todavía no tiene recomendaciones
- **THEN** el bloque muestra la acción de generarlas y explica que usará la clave de IA

#### Scenario: Error de generación

- **WHEN** la generación falla
- **THEN** el error queda dentro del bloque
- **AND** los ingredientes, los pasos y el resto de la receta siguen visibles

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

### Requirement: Anotaciones del lexicón en el detalle

El detalle de la receta SHALL anotar los términos del lexicón presentes en la descripción, los ingredientes, los pasos y el mise en place, mostrando el texto original sin alterarlo y sin anotar URLs ni direcciones de correo.

#### Scenario: Término en un paso

- **WHEN** una persona abre una receta cuyos pasos contienen un término del catálogo
- **THEN** el término aparece subrayado y abre su definición
- **AND** el resto del paso conserva el texto y el formato originales

#### Scenario: Receta sin términos conocidos

- **WHEN** una receta no contiene ningún término del catálogo
- **THEN** los textos se muestran igual que antes, sin subrayados ni controles añadidos

#### Scenario: Enlace de origen

- **WHEN** el detalle muestra la URL del vídeo de origen
- **THEN** esa URL no se anota aunque contenga una palabra del catálogo

### Requirement: Menú visual de filtros de la biblioteca

La biblioteca SHALL ofrecer un menú de filtros accesible con una portada por categoría de plato, un selector de tiempo de comida, tipo de plato, tiempo máximo y búsqueda por texto. Los filtros SHALL combinarse entre sí, reflejarse en la URL, mostrar cuáles están activos y poder limpiarse. Las portadas SHALL tener texto alternativo y una reserva cuando falten. El menú MUST NOT desbordar horizontalmente a 375 px ni introducir tokens visuales nuevos.

#### Scenario: Abrir el menú de filtros

- **WHEN** una persona abre la biblioteca
- **THEN** puede abrir un menú con las portadas de las categorías y los filtros disponibles
- **AND** el menú indica la categoría y los filtros activos

#### Scenario: Elegir una categoría visual

- **WHEN** una persona selecciona la portada de una categoría
- **THEN** el listado muestra solo las recetas de esa categoría
- **AND** la portada seleccionada se distingue del resto

#### Scenario: Combinar filtros

- **WHEN** una persona combina una categoría con un tiempo de comida y un tiempo máximo
- **THEN** el listado muestra solo las recetas que cumplen todos los criterios

#### Scenario: Filtros activos y limpieza

- **WHEN** una persona revisa los filtros aplicados
- **THEN** ve cada filtro activo y puede quitarlo por separado o limpiarlos todos
- **AND** el listado vuelve al orden por defecto al limpiar

#### Scenario: Persistencia en la URL

- **WHEN** una persona recarga o comparte la vista filtrada
- **THEN** el menú y el listado conservan los mismos filtros

#### Scenario: Categoría sin portada

- **WHEN** falta la imagen de una categoría
- **THEN** la tarjeta mantiene su nombre y una reserva visual legible
- **AND** la categoría sigue siendo seleccionable

#### Scenario: Teclado y pantalla pequeña

- **WHEN** una persona recorre el menú con el teclado o lo abre a 375 px
- **THEN** el foco es visible, Escape cierra el menú y las portadas se alcanzan con Tab
- **AND** no hay solapamientos ni scroll horizontal
