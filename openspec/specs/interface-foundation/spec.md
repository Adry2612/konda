# interface-foundation Specification

## Purpose
Define el armazón visual y lingüístico común de Konda: navegación, tema dark editorial, tipografía, iconografía y conmutación de idioma sobre los que se construyen el resto de capacidades.

## Requirements

### Requirement: Tema dark editorial

Toda la interfaz SHALL usar el tema oscuro por defecto con fondo carbón, superficies apenas más claras, texto blanco roto y un único acento carmesí reservado para estados activos, alertas, la firma de marca y el bloque de consejos de receta. El carmesí MUST NOT usarse como fondo de otras secciones completas.

#### Scenario: Contraste de texto

- **WHEN** se revisa cualquier texto sobre su superficie
- **THEN** el contraste cumple el nivel AA de WCAG para texto normal

#### Scenario: Uso del acento

- **WHEN** se recorre la interfaz
- **THEN** el carmesí aparece solo en elementos con significado —estado activo, aviso, sello o bloque de consejos— y nunca como fondo de otras secciones completas

### Requirement: Jerarquía tipográfica

La interfaz SHALL combinar una sans de sistema para cuerpo y controles, una monoespaciada para métricas, tiempos y unidades, y una serif editorial para títulos de impacto, y MUST NOT usar Inter, Roboto ni Open Sans. Un refactor MUST NOT cambiar el tamaño computado, la familia, el interletraje, la altura de línea ni el color del texto existente. El código nuevo SHALL reutilizar los tamaños ya presentes y MUST NOT introducir un paso nuevo sin una decisión de diseño.

#### Scenario: Métricas y tiempos

- **WHEN** se muestran tiempos de cocción, cantidades o etiquetas técnicas
- **THEN** se componen en la familia monoespaciada

#### Scenario: Título principal de una vista

- **WHEN** se muestra el encabezado de la biblioteca o del Service Mode
- **THEN** usa la familia serif editorial con interletraje cerrado y altura de línea ajustada

#### Scenario: Reutilización de tamaños

- **WHEN** se escribe código nuevo o se refactoriza una vista
- **THEN** se reutilizan los tamaños tipográficos ya presentes en la aplicación
- **AND** no se introduce un tamaño nuevo sin una decisión de diseño

#### Scenario: Refactor sin cambio visual

- **WHEN** se extrae lógica o se divide un componente existente
- **THEN** el tamaño computado, la familia, el interletraje, la altura de línea y el color del texto no cambian

### Requirement: Iconografía consistente

El sistema SHALL usar exclusivamente la familia Phosphor Icons con un peso de trazo uniforme y MUST NOT incorporar Lucide, Feather ni Heroicons.

#### Scenario: Icono en un control

- **WHEN** un botón o enlace incluye un icono
- **THEN** el icono pertenece a Phosphor, comparte el peso definido y no se usa como única etiqueta accesible

#### Scenario: Icono decorativo

- **WHEN** un icono no aporta información adicional al texto
- **THEN** se marca como decorativo para las tecnologías de asistencia

### Requirement: Idioma de la interfaz ES/EN

La aplicación SHALL estar disponible en español e inglés, con español por defecto, y SHALL conservar la preferencia de idioma entre sesiones y dispositivos.

#### Scenario: Primer acceso

- **WHEN** una persona abre Konda por primera vez sin preferencia guardada
- **THEN** la interfaz se muestra en español

#### Scenario: Cambio de idioma

- **WHEN** una persona cambia el idioma a inglés
- **THEN** todos los textos de interfaz, mensajes de error y formatos de fecha y número pasan a inglés sin recargar la página

#### Scenario: Idioma persistido

- **WHEN** una persona vuelve a abrir la aplicación después de cambiar el idioma
- **THEN** la interfaz se muestra en el idioma elegido

#### Scenario: Texto sin traducir

- **WHEN** falta una traducción para una clave en el idioma activo
- **THEN** el sistema muestra el texto en español como respaldo y no la clave técnica

### Requirement: Armazón de navegación

El sistema SHALL ofrecer una navegación persistente hacia Biblioteca, Recetario, Despensa y Ajustes que indique la sección activa, funcione con teclado y se adapte a pantallas pequeñas sin ocultar accesos esenciales.

#### Scenario: Sección activa

- **WHEN** una persona está en la despensa
- **THEN** el elemento de navegación de despensa aparece como activo y los demás como inactivos

#### Scenario: Recetario activo

- **WHEN** una persona está en el recetario
- **THEN** el elemento de navegación del recetario aparece como activo
- **AND** el detalle de una receta abierta desde el recetario no marca Recetario como activo

#### Scenario: Navegación por teclado

- **WHEN** una persona recorre la navegación con Tab y activa un elemento con Intro
- **THEN** el foco es visible en todo momento y la sección correspondiente se abre

#### Scenario: Pantalla pequeña

- **WHEN** la ventana se reduce al ancho de un móvil
- **THEN** la navegación sigue dando acceso a las cuatro secciones sin desbordar horizontalmente

### Requirement: Movimiento sobrio y respeto a la preferencia de movimiento reducido

Las animaciones SHALL limitarse a transformaciones y opacidad, con transiciones breves, y MUST desactivarse cuando el sistema operativo indique movimiento reducido.

#### Scenario: Entrada de contenido

- **WHEN** una vista aparece por primera vez
- **THEN** sus bloques entran con un desplazamiento corto y un fundido, sin rebotes ni efectos llamativos

#### Scenario: Movimiento reducido activado

- **WHEN** la preferencia de movimiento reducido está activa
- **THEN** el contenido aparece en su posición final sin animación de entrada

### Requirement: Marca Konda

El sistema SHALL usar el sello rojo oficial de Konda como logotipo en el icono de la aplicación y de la pestaña, en la pantalla de acceso y en el encabezado del armazón autenticado, siempre con una etiqueta accesible que lo identifique. MUST NOT usar la variante oscura como icono de la aplicación ni como logo de la pantalla de acceso.

#### Scenario: Sello en el encabezado

- **WHEN** se muestra el encabezado autenticado
- **THEN** aparece el sello rojo junto al nombre Konda
- **AND** el enlace de inicio conserva un nombre accesible

#### Scenario: Icono de la aplicación

- **WHEN** se abre Konda en una pestaña o se añade a la pantalla de inicio
- **THEN** se usa el sello rojo como favicon e icono

#### Scenario: Sello en el acceso

- **WHEN** se muestra la pantalla de acceso
- **THEN** aparece el sello rojo como logotipo de Konda
- **AND** la imagen tiene un nombre accesible

#### Scenario: Sello decorativo repetido

- **WHEN** la marca se usa como elemento meramente decorativo en una tarjeta o estado vacío
- **THEN** se oculta a las tecnologías de asistencia para no duplicar la etiqueta

### Requirement: Acceso al glosario en la navegación

El armazón autenticado SHALL incluir un acceso al glosario junto a Biblioteca, Recetario, Despensa y Ajustes, con el nombre traducido, estado activo y funcionamiento por teclado.

#### Scenario: Sección activa

- **WHEN** una persona está en `/glossary`
- **THEN** el acceso al glosario aparece como activo y los demás como inactivos

#### Scenario: Navegación por teclado

- **WHEN** una persona recorre la navegación con Tab
- **THEN** el acceso al glosario recibe el foco visible y se activa con Intro

#### Scenario: Pantalla pequeña

- **WHEN** la ventana mide 375 px
- **THEN** el acceso sigue disponible sin desbordar la cabecera
- **AND** conserva un nombre accesible aunque la etiqueta visible esté oculta

### Requirement: Adaptación responsive de todas las vistas

Todas las vistas SHALL adaptarse a 375, 768 y 1280 px sin scroll horizontal, sin texto recortado y sin controles fuera de alcance. Los bloques densos SHALL refluir a una columna cuando el ancho disponible no permita su disposición amplia. Los ajustes responsive MUST NOT cambiar la identidad visual —colores, familias, tamaños, radios o jerarquía— salvo lo imprescindible para evitar desbordamiento o solape.

#### Scenario: Vista a 375 px

- **WHEN** una persona abre cualquier ruta de la aplicación en una ventana de 375 px
- **THEN** la página no produce scroll horizontal
- **AND** la navegación y la acción principal de la vista siguen visibles y utilizables

#### Scenario: Vista a 768 px

- **WHEN** una persona abre una vista con dos columnas o una tabla en una ventana de 768 px
- **THEN** el contenido refluye sin solaparse ni salirse de su tarjeta
- **AND** ninguna etiqueta o cifra queda recortada

#### Scenario: Vista a 1280 px

- **WHEN** una persona abre la misma vista en una ventana de 1280 px
- **THEN** los bloques usan el ancho disponible sin estirar el texto más allá de una medida legible

#### Scenario: Componente en columna estrecha

- **WHEN** un componente reutilizable se coloca en una columna más estrecha que su contenedor habitual
- **THEN** su contenido se reorganiza según el ancho del contenedor y no según el de la ventana

#### Scenario: Contenido largo

- **WHEN** un título, una etiqueta o un nombre de botella es más largo que su contenedor
- **THEN** el texto se parte o se trunca de forma controlada sin desbordar la tarjeta

#### Scenario: Objetivos táctiles

- **WHEN** una persona usa la interfaz en una pantalla táctil
- **THEN** los controles interactivos tienen un área de al menos 44 × 44 px

#### Scenario: Sin rediseño

- **WHEN** se corrige un desbordamiento o un solape
- **THEN** se conservan los tokens, familias, tamaños y jerarquía existentes
- **AND** no se introducen colores, fuentes, radios ni espaciados nuevos

#### Scenario: Recorrido de todas las rutas

- **WHEN** se ejecuta la suite responsive sobre biblioteca, recetario, detalle de receta, captura, revisión pendiente, despensa, ajustes, glosario, acceso y Service Mode
- **THEN** cada ruta pasa los tres anchos sin desbordamiento horizontal

### Requirement: Controles de selección sin solapamiento

Los controles de selección de la interfaz SHALL reservar espacio a la derecha para su indicador y MUST NOT permitir que el texto de la opción elegida se solape con él. El indicador SHALL ser visible, pertenecer a la iconografía del sistema y mantener el foco de teclado visible.

#### Scenario: Selector con texto largo

- **WHEN** una opción seleccionada ocupa todo el ancho disponible de un control de selección
- **THEN** el texto se recorta antes de invadir el espacio del indicador
- **AND** el indicador sigue completo y legible

#### Scenario: Pantalla pequeña

- **WHEN** la interfaz se muestra a 375 px de ancho
- **THEN** los selectores de la biblioteca y del bloque de maridaje no se solapan ni desbordan horizontalmente

#### Scenario: Pantalla grande

- **WHEN** la interfaz se muestra a 1280 px de ancho
- **THEN** los selectores mantienen la misma separación entre texto e indicador

#### Scenario: Foco por teclado

- **WHEN** una persona recorre un selector con Tab
- **THEN** el foco es visible en todo el control, incluido el indicador
- **AND** el selector sigue funcionando con las teclas del sistema

### Requirement: Bloque de consejos carmesí

El bloque SHALL usar como fondo el carmesí claro del texto de acento y escribir los consejos en carmesí profundo con contraste AA. La etiqueta «Consejos»/«Tips» SHALL quedar dentro del bloque, recortada sobre el borde superior con el fondo de la página, y usar la monoespaciada de las etiquetas de chef. SHALL mantener la misma composición en revisión y detalle, MUST NOT recortar la etiqueta ni desbordar a 375 px, y MUST NOT añadir movimiento.

#### Scenario: Revisión con consejos

- **WHEN** una persona revisa un borrador con consejos
- **THEN** los consejos aparecen en el bloque carmesí bajo los pasos
- **AND** la etiqueta queda dentro del bloque, recortada sobre el borde superior
- **AND** la numeración de los pasos no cambia

#### Scenario: Detalle con consejos

- **WHEN** una persona abre una receta guardada con consejos
- **THEN** ve el mismo bloque carmesí después de los pasos y antes de «Para acompañar»
- **AND** conserva la etiqueta y el tratamiento visual de la revisión

#### Scenario: Etiqueta en el borde superior

- **WHEN** la etiqueta se recorta en el borde superior del bloque
- **THEN** se lee sobre el fondo de la página y sobre el bloque
- **AND** la palabra queda dentro del bloque

#### Scenario: Etiqueta en pantalla pequeña

- **WHEN** la vista se muestra a 375 px de ancho
- **THEN** la etiqueta se ve completa y no se recorta
- **AND** el bloque no provoca desbordamiento horizontal

#### Scenario: Contraste y estructura

- **WHEN** se revisa el bloque con tecnologías de asistencia
- **THEN** la etiqueta es un encabezado real asociado al bloque
- **AND** el contraste de la etiqueta y de los consejos cumple AA

#### Scenario: Bloque sin consejos

- **WHEN** la receta o el borrador no tiene consejos
- **THEN** el bloque no se muestra
- **AND** no deja un hueco reservado

#### Scenario: Movimiento reducido

- **WHEN** la preferencia de movimiento reducido está activa
- **THEN** el bloque aparece en su posición final sin animación
