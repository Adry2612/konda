# culinary-lexicon Specification

## Purpose

Define un catálogo bilingüe de vocabulario y técnicas culinarias, su consulta en una sección propia y la anotación de términos dentro de las recetas para que se puedan entender sin salir de ellas.

## Requirements

### Requirement: Catálogo curado y bilingüe

El sistema SHALL disponer de un catálogo versionado de entradas de vocabulario y técnicas, cada una con término, alias, categoría y definición en español e inglés. El catálogo MUST NOT generarse con IA en tiempo de ejecución.

#### Scenario: Entrada bilingüe

- **WHEN** una persona consulta una entrada con la interfaz en español
- **THEN** ve el término y la definición en español
- **AND** al cambiar a inglés ve el término y la definición en inglés

#### Scenario: Tipo de entrada

- **WHEN** una persona consulta una entrada
- **THEN** el sistema indica si es vocabulario o técnica
- **AND** las dos familias comparten catálogo pero se pueden filtrar por separado

#### Scenario: Término desconocido

- **WHEN** una receta usa una palabra que no existe en el catálogo
- **THEN** esa palabra no se anota ni abre ninguna definición

### Requirement: Coincidencia determinista

La anotación SHALL normalizar mayúsculas y acentos, usar los alias declarados, priorizar la coincidencia más larga y MUST NOT anidar dos anotaciones ni marcar términos dentro de URLs, correos o bloques de código.

#### Scenario: Término de varias palabras

- **WHEN** un paso contiene «mise en place»
- **THEN** se anota la expresión completa una sola vez

#### Scenario: Flexión declarada como alias

- **WHEN** un paso usa «salteado» y el catálogo declara ese alias para «saltear»
- **THEN** se anota «salteado» y la definición mostrada es la de «saltear»

#### Scenario: Coincidencia solapada

- **WHEN** el texto contiene un término corto dentro de otro más largo del catálogo
- **THEN** se anota solo el término más largo
- **AND** el corto no genera una segunda anotación dentro de la primera

#### Scenario: URL en el texto

- **WHEN** el texto anotable incluye una URL o una dirección de correo
- **THEN** ninguna parte de esa URL o dirección se convierte en un término interactivo

### Requirement: Sección del glosario

El sistema SHALL ofrecer una ruta `/glossary` con buscador, filtros «Todo», «Vocabulario» y «Técnicas», el número de entradas y una lista editorial de términos y definiciones en el idioma activo.

#### Scenario: Consulta del glosario

- **WHEN** una persona abre el glosario
- **THEN** ve las entradas agrupadas o listadas con su término y definición
- **AND** puede filtrar por vocabulario o técnicas

#### Scenario: Búsqueda

- **WHEN** una persona busca por término o por una palabra de la definición
- **THEN** la lista se reduce a las entradas coincidentes sin distinguir mayúsculas ni acentos

#### Scenario: Sin resultados

- **WHEN** la búsqueda no coincide con ninguna entrada
- **THEN** el sistema lo indica y ofrece limpiar la búsqueda

#### Scenario: Entrada sin recetas

- **WHEN** una entrada no aparece en ninguna receta de la persona
- **THEN** sigue disponible en el glosario y no se muestra como error

### Requirement: Vídeo de ejemplo en las técnicas

El sistema SHALL permitir que las técnicas incluyan un vídeo de ejemplo de YouTube verificado. Cuando exista, SHALL mostrar una miniatura con título y autor y SHALL abrirlo en un diálogo con el reproductor sin cookies; el iframe MUST NOT cargarse hasta que la persona lo abra. Una técnica sin vídeo MUST NOT mostrar huecos ni controles.

#### Scenario: Técnica con vídeo

- **WHEN** una persona consulta una técnica que tiene vídeo
- **THEN** ve una miniatura con el título, el autor y una señal de reproducción
- **AND** la entrada se marca como «Vídeo»

#### Scenario: Reproducción

- **WHEN** una persona activa la miniatura con ratón o teclado
- **THEN** se abre un diálogo con el reproductor de YouTube sin cookies
- **AND** se muestran el título, el autor y un enlace para abrirlo en YouTube

#### Scenario: Carga diferida

- **WHEN** la página del glosario se abre sin activar ningún vídeo
- **THEN** no se carga ningún iframe de YouTube

#### Scenario: Cierre del vídeo

- **WHEN** la persona pulsa Escape, el botón de cerrar o fuera del diálogo
- **THEN** el diálogo se cierra y el foco vuelve a la miniatura

#### Scenario: Técnica sin vídeo

- **WHEN** una técnica no tiene vídeo
- **THEN** no se muestra miniatura, marca ni diálogo

#### Scenario: Idioma del vídeo

- **WHEN** la interfaz está en inglés
- **THEN** el título del vídeo y las etiquetas se muestran en inglés
- **AND** el nombre del autor se mantiene en su forma original

### Requirement: Anotación inline con definición accesible

Los términos del catálogo SHALL aparecer subrayados con una pincelada de tinta carmesí y SHALL abrir una definición pequeña al pasar el ratón, al recibir foco o al tocarlos en pantalla táctil. La definición SHALL cerrarse con Escape, con un clic fuera y al perder el foco, y SHALL ser navegable por teclado.

#### Scenario: Apertura con ratón

- **WHEN** una persona pasa el ratón sobre un término anotado
- **THEN** aparece un popover con el término, su tipo, la definición y un enlace a su entrada del glosario

#### Scenario: Apertura con teclado

- **WHEN** una persona llega al término con Tab y lo activa con Intro o Espacio
- **THEN** la definición se abre y el foco permanece en el término
- **AND** Escape la cierra y devuelve el foco al término

#### Scenario: Pantalla táctil

- **WHEN** una persona toca un término en un dispositivo sin hover
- **THEN** la definición se abre como una hoja inferior y se cierra al tocar fuera o con el botón de cerrar

#### Scenario: Texto seleccionable

- **WHEN** una persona selecciona o copia texto que contiene un término
- **THEN** el texto copiado no incluye marcas, etiquetas ni el contenido del popover

### Requirement: Retroactividad sin coste de IA

La anotación SHALL aplicarse en tiempo de lectura a todas las recetas guardadas, incluidas las anteriores al catálogo, sin volver a extraerlas, sin llamadas al proveedor de IA y sin almacenar anotaciones por receta.

#### Scenario: Receta anterior

- **WHEN** una persona abre una receta guardada antes de existir el catálogo
- **THEN** sus términos conocidos aparecen anotados igualmente

#### Scenario: Sin clave de IA

- **WHEN** una persona sin clave de IA abre una receta o el glosario
- **THEN** las anotaciones, definiciones y búsqueda siguen funcionando

### Requirement: Límites de anotación y alias seguros

La anotación SHALL respetar los límites de palabra y MUST NOT marcar un término cuando forme parte de un compuesto unido por guion, apóstrofo o guion bajo, ni cuando esté pegado a letras o números. Las marcas y nombres propios de una lista explícita SHALL quedar fuera de la anotación. Los alias SHALL ser formas inequívocas del término y MUST NOT coincidir con palabras comunes no culinarias sin una protección explícita.

#### Scenario: Marca con guion

- **WHEN** el texto contiene «Coca-Cola»
- **THEN** ninguna parte de la marca se anota
- **AND** «cola» no abre la definición de «colar»

#### Scenario: Marca con espacio

- **WHEN** el texto contiene «Coca Cola»
- **THEN** «cola» no se anota como forma de «colar»

#### Scenario: Compuesto unido

- **WHEN** el texto contiene un compuesto como «coca_cola» o «cola-de-caballo»
- **THEN** el término interior no se anota

#### Scenario: Término con puntuación normal

- **WHEN** el texto contiene «colar, luego servir»
- **THEN** «colar» se anota y conserva la puntuación original

#### Scenario: Alias ambiguo retirado

- **WHEN** el texto usa «cola» como sustantivo común
- **THEN** no se anota como forma de «colar»

#### Scenario: Alias inequívoco conservado

- **WHEN** el texto contiene «colado» o «colada»
- **THEN** se anotan como formas de «colar»

### Requirement: Cobertura de términos clásicos

El catálogo SHALL incluir `mirepoix`, `macedonia`, `batonnet`, `tourné` y `paysanne`, con término, alias y definición en español e inglés. `mirapoix` SHALL reconocerse como alias de `mirepoix`.

#### Scenario: Mirepoix

- **WHEN** una receta usa «mirepoix»
- **THEN** el término se anota y muestra su definición
- **AND** la definición explica la mezcla de cebolla, zanahoria y apio

#### Scenario: Falta ortográfica habitual

- **WHEN** una receta usa «mirapoix»
- **THEN** se anota como `mirepoix` y muestra la misma definición

#### Scenario: Cortes clásicos

- **WHEN** una receta usa «macedonia», «batonnet», «tourné» o «paysanne»
- **THEN** cada término se anota con su definición

#### Scenario: Interfaz en inglés

- **WHEN** la interfaz está en inglés y el texto usa el término inglés de una entrada nueva
- **THEN** se anota y muestra la definición en inglés

#### Scenario: Sin vídeo obligatorio

- **WHEN** una entrada nueva no tiene vídeo de ejemplo
- **THEN** la entrada sigue disponible en el glosario y no muestra controles de vídeo
