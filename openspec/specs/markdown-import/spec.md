# markdown-import Specification

## Purpose

Permite convertir un recetario en markdown en una cola de recetas importadas, conservando el texto, la portada y el control de la persona sobre lo que entra en su biblioteca.

## Requirements

### Requirement: Selector de markdown dentro del modo texto

La comanda de captura SHALL ofrecer, dentro del modo «Desde texto» y sin cambiar de sección, un control para seleccionar archivos `.md` o `.markdown`. El control MUST conservar el texto ya escrito en el área de texto y MUST NOT enviar ese texto al extraer el archivo. El contenido del archivo SHALL procesarse con la misma extracción que un texto pegado y SHALL abrir la revisión en el acto.

#### Scenario: Archivo elegido desde el modo texto

- **WHEN** una persona está en el modo texto y elige un archivo markdown válido con la clave configurada
- **THEN** el archivo se importa y el sistema inicia la misma extracción que un texto pegado
- **AND** la persona ve la revisión de las recetas encontradas
- **AND** el texto que ya había escrito no se envía a la extracción

#### Scenario: Archivo elegido sin clave

- **WHEN** una persona sin clave elige un archivo markdown válido
- **THEN** las recetas quedan en la cola de pendientes
- **AND** la interfaz explica que hace falta la clave para extraerlas

#### Scenario: Extensión no admitida

- **WHEN** la persona elige un archivo que no termina en `.md` o `.markdown`
- **THEN** el sistema lo rechaza con un mensaje que explica los formatos admitidos
- **AND** no crea ninguna receta pendiente

### Requirement: Límites de lectura del archivo

El sistema SHALL leer los archivos como texto UTF-8 y SHALL rechazar los que estén vacíos, superen 2 MB o no se puedan decodificar, sin perder el texto de la comanda ni crear pendientes parciales.

#### Scenario: Archivo vacío

- **WHEN** la persona elige un archivo sin contenido
- **THEN** el sistema lo rechaza con un mensaje comprensible
- **AND** no crea pendientes y la comanda sigue utilizable

#### Scenario: Archivo demasiado grande

- **WHEN** el archivo supera el máximo admitido
- **THEN** el sistema lo rechaza antes de procesarlo y explica el límite
- **AND** no crea pendientes parciales

### Requirement: División del archivo en recetas

El sistema SHALL dividir el archivo en una receta pendiente por cada bloque delimitado por un encabezado `#` o `##` o por un separador `---` rodeado de líneas en blanco. El frontmatter YAML SHALL admitirse al inicio del archivo o de cada bloque y cada pendiente SHALL conservar el cuerpo markdown completo de su bloque.

#### Scenario: Varias recetas con encabezados

- **WHEN** un archivo contiene tres secciones con encabezados `#` o `##`
- **THEN** se crean tres recetas pendientes en el mismo orden en que aparecen

#### Scenario: Separadores sin encabezado

- **WHEN** un archivo separa sus recetas con `---` y no usa encabezados
- **THEN** cada fragmento entre separadores se trata como una receta pendiente

#### Scenario: Archivo sin recetas reconocibles

- **WHEN** el archivo no contiene ningún bloque con contenido de receta
- **THEN** el sistema lo indica y no crea pendientes
- **AND** el texto anterior de la comanda permanece intacto

### Requirement: Título y metadatos de cada receta

Cada pendiente SHALL tomar como título el campo `title` del frontmatter o, en su defecto, el texto de su encabezado. Si tampoco hay encabezado, SHALL usar la primera línea con contenido y MUST NOT inventar datos que el archivo no aporte.

#### Scenario: Título en frontmatter

- **WHEN** un bloque declara `title` en su frontmatter
- **THEN** la receta pendiente muestra ese título aunque el encabezado diga otra cosa

#### Scenario: Título desde el encabezado

- **WHEN** un bloque no declara `title` pero empieza por un encabezado
- **THEN** el texto del encabezado se usa como título de la pendiente

#### Scenario: Bloque sin encabezado ni frontmatter

- **WHEN** un bloque solo contiene texto de receta
- **THEN** la primera línea con contenido se usa como título
- **AND** el resto del bloque se conserva como cuerpo

### Requirement: Imagen de portada desde el markdown

Cada bloque SHALL aceptar una portada declarada en el frontmatter (`cover`, `image` o alias habituales) o, en su defecto, la primera imagen del bloque en markdown, HTML o referencia. Una imagen suelta antes del primer encabezado SHALL usarse como portada de la primera receta si su frontmatter no declara otra.

#### Scenario: Imagen con otra sintaxis

- **WHEN** el bloque incluye una etiqueta `<img src="...">` o una imagen por referencia
- **THEN** el sistema usa esa imagen como portada igual que una imagen markdown normal

#### Scenario: Imagen antes del primer encabezado

- **WHEN** el archivo empieza con una imagen suelta y después el primer encabezado de receta
- **THEN** la primera receta usa esa imagen como portada

#### Scenario: Bloque sin imagen

- **WHEN** un bloque no declara ni incluye ninguna imagen
- **THEN** la pendiente se crea sin portada y sin hueco reservado

### Requirement: Formatos y defensas de la portada

El sistema SHALL aceptar URL públicas `https` o `http` y data URI de JPEG, PNG, WebP, AVIF o GIF de hasta 2 MB, SHALL guardar una copia en el almacenamiento de portadas y MUST NOT descargar hosts privados ni tipos no admitidos.

#### Scenario: Imagen por URL

- **WHEN** un bloque referencia `https://ejemplo.com/portada.jpg` como imagen
- **THEN** la pendiente guarda una copia de la imagen y la usa como portada

#### Scenario: Imagen WebP o AVIF

- **WHEN** la imagen declarada es WebP o AVIF, aunque el servidor la entregue con un tipo genérico
- **THEN** el sistema reconoce el formato por su contenido y la guarda con la extensión correcta

#### Scenario: Imagen embebida

- **WHEN** un bloque incluye una data URI de un formato admitido dentro del límite de tamaño
- **THEN** la pendiente decodifica la imagen y la usa como portada

#### Scenario: Imagen no válida

- **WHEN** la imagen apunta a un host privado, usa otro tipo o supera el límite
- **THEN** la receta queda pendiente sin portada
- **AND** el resultado avisa de que la imagen se omitió sin impedir la importación

### Requirement: Encolado idempotente

El sistema SHALL encolar cada receta válida como pendiente de la cuenta antes de iniciar la extracción y SHALL evitar duplicados exactos mediante una huella del contenido normalizado. La cola SHALL conservar las recetas que no se hayan revisado si la persona interrumpe la revisión. Un fallo en un bloque MUST NOT impedir que los demás se encolen, y el resultado SHALL indicar cuántas recetas se importaron y cuántas se omitieron.

#### Scenario: Importación parcial

- **WHEN** un archivo contiene tres bloques y uno no se puede procesar
- **THEN** las otras dos quedan pendientes
- **AND** el resultado informa de la receta omitida sin ocultar las demás

#### Scenario: Reimportación del mismo archivo

- **WHEN** la persona importa de nuevo un archivo que ya había importado
- **THEN** no se crean pendientes duplicados
- **AND** el resultado indica cuántas ya estaban importadas
- **AND** las recetas ya encoladas se incluyen igualmente en la extracción inmediata

#### Scenario: Reimportación de una receta ya guardada o descartada

- **WHEN** la persona reimporta un archivo cuya receta ya se había guardado o descartado
- **THEN** no se duplica la receta guardada; si le faltaba la portada, la reimportación la repara
- **AND** una receta descartada vuelve a la cola y, si esta vez se resuelve su imagen, recupera la portada

#### Scenario: Revisión interrumpida

- **WHEN** la persona importa varias recetas y abandona la revisión a medias
- **THEN** las recetas que no revisó siguen en la cola de pendientes
- **AND** las que guardó o descartó no vuelven a aparecer

### Requirement: Portada al guardar la receta

Al confirmar una receta pendiente, el sistema SHALL mover o, si mover no está disponible, copiar su imagen al espacio de portadas de la receta y SHALL asignarla como portada. Si la imagen ya no está disponible, SHALL guardar la receta sin portada y avisar.

#### Scenario: Guardado con portada

- **WHEN** una pendiente con imagen se confirma
- **THEN** la receta se guarda con esa imagen como portada
- **AND** la imagen deja de estar asociada a la pendiente

#### Scenario: Portada no disponible al guardar

- **WHEN** la imagen de la pendiente ya no se puede recuperar
- **THEN** la receta se guarda sin portada
- **AND** la interfaz avisa de que la portada se perdió
