# Spec Delta

## ADDED Requirements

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

## MODIFIED Requirements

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
