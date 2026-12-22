# Spec Delta

## MODIFIED Requirements

### Requirement: Jerarquía tipográfica

La interfaz SHALL combinar una sans de sistema para cuerpo y controles, una monoespaciada para métricas, tiempos y unidades, y una serif editorial para títulos de impacto, y MUST NOT usar Inter, Roboto ni Open Sans. Un refactor MUST NOT cambiar el tamaño computado, la familia, el interletraje, la altura de línea ni el color del texto existente. El código nuevo SHALL reutilizar los tamaños ya presentes y MUST NOT introducir un paso nuevo sin una decisión de diseño.

#### Scenario: Métricas y tiempos

- **WHEN** se muestran tiempos de cocción, cantidades o etiquetas técnicas
- **THEN** se componen en la familia monoespaciada

#### Scenario: Título principal de una vista

- **WHEN** se muestra el encabezado de Inicio, del recetario o del Service Mode
- **THEN** usa la familia serif editorial con interletraje cerrado y altura de línea ajustada

#### Scenario: Reutilización de tamaños

- **WHEN** se escribe código nuevo o se refactoriza una vista
- **THEN** se reutilizan los tamaños tipográficos ya presentes en la aplicación
- **AND** no se introduce un tamaño nuevo sin una decisión de diseño

#### Scenario: Refactor sin cambio visual

- **WHEN** se extrae lógica o se divide un componente existente
- **THEN** el tamaño computado, la familia, el interletraje, la altura de línea y el color del texto no cambian

### Requirement: Armazón de navegación

El sistema SHALL ofrecer una navegación persistente hacia Inicio, Recetario, Despensa y Ajustes que indique la sección activa, funcione con teclado y se adapte a pantallas pequeñas sin ocultar accesos esenciales.

#### Scenario: Sección activa

- **WHEN** una persona está en la despensa
- **THEN** el elemento de navegación de despensa aparece como activo y los demás como inactivos

#### Scenario: Inicio activo

- **WHEN** una persona está en la raíz o en la captura de una receta nueva
- **THEN** el elemento de navegación de Inicio aparece como activo y los demás como inactivos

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

### Requirement: Acceso al glosario en la navegación

El armazón autenticado SHALL incluir un acceso al glosario junto a Inicio, Recetario, Despensa y Ajustes, con el nombre traducido, estado activo y funcionamiento por teclado.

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

- **WHEN** se ejecuta la suite responsive sobre inicio, recetario, detalle de receta, captura, revisión pendiente, despensa, ajustes, glosario, acceso y Service Mode
- **THEN** cada ruta pasa los tres anchos sin desbordamiento horizontal

### Requirement: Controles de selección sin solapamiento

Los controles de selección de la interfaz SHALL reservar espacio a la derecha para su indicador y MUST NOT permitir que el texto de la opción elegida se solape con él. El indicador SHALL ser visible, pertenecer a la iconografía del sistema y mantener el foco de teclado visible.

#### Scenario: Selector con texto largo

- **WHEN** una opción seleccionada ocupa todo el ancho disponible de un control de selección
- **THEN** el texto se recorta antes de invadir el espacio del indicador
- **AND** el indicador sigue completo y legible

#### Scenario: Pantalla pequeña

- **WHEN** la interfaz se muestra a 375 px de ancho
- **THEN** los selectores del recetario y del bloque de maridaje no se solapan ni desbordan horizontalmente

#### Scenario: Pantalla grande

- **WHEN** la interfaz se muestra a 1280 px de ancho
- **THEN** los selectores mantienen la misma separación entre texto e indicador

#### Scenario: Foco por teclado

- **WHEN** una persona recorre un selector con Tab
- **THEN** el foco es visible en todo el control, incluido el indicador
- **AND** el selector sigue funcionando con las teclas del sistema
