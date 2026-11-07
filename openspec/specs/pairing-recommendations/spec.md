# pairing-recommendations Specification

## Purpose
Recomienda bebidas y acompañamientos que encajan con un plato a partir de un perfil gustativo inferido, un motor de reglas explicable y un catálogo curado con opciones para distintos presupuestos y tiendas.

## Requirements

### Requirement: Perfil del plato

El sistema SHALL inferir una sola vez un perfil estructurado de la receta —peso, grasa, acidez, dulzor, picante, umami, ahumado, salinidad, presencia de salsa, proteína dominante y momento del menú— y SHALL guardarlo junto con la versión del perfil usado. El perfil SHALL ser visible para la persona.

#### Scenario: Inferencia del perfil

- **WHEN** una persona pide recomendaciones para una receta
- **THEN** el sistema obtiene un perfil con los campos del esquema y lo guarda con la receta

#### Scenario: Datos incompletos

- **WHEN** la receta no permite inferir un campo con confianza
- **THEN** el sistema usa la clasificación existente o un valor neutro
- **AND** no inventa un dato que cambie el maridaje sin base

#### Scenario: Perfil visible

- **WHEN** se muestran las recomendaciones
- **THEN** la persona ve un resumen legible del perfil con el que se ha calculado el maridaje

### Requirement: Motor determinista y explicado

Las recomendaciones SHALL calcularse con reglas explícitas sobre el perfil y SHALL ser deterministas: el mismo perfil y la misma versión del catálogo producen la misma selección. Cada recomendación de estilo SHALL incluir al menos un motivo comprensible. El precio MUST NOT modificar la puntuación del estilo.

#### Scenario: Repetición

- **WHEN** se generan dos veces las recomendaciones para el mismo perfil y catálogo
- **THEN** la selección de estilos y acompañamientos es la misma

#### Scenario: Motivo del encaje

- **WHEN** se muestra una bebida recomendada
- **THEN** se explica por qué encaja con el perfil del plato en un párrafo detallado
- **AND** el motivo procede de una regla aplicada, no de texto libre
- **AND** no se presenta como una lista de puntos separados

#### Scenario: Cambio de presupuesto

- **WHEN** la persona cambia el tramo de precio
- **THEN** cambian las botellas mostradas
- **AND** los estilos recomendados no cambian por el precio

#### Scenario: Sin encaje suficiente

- **WHEN** ningún estilo supera el umbral mínimo para el perfil
- **THEN** el sistema no fuerza un maridaje y lo indica con una alternativa razonable o una explicación

### Requirement: Catálogo curado y verificable

El sistema SHALL usar un catálogo versionado de estilos, bebidas y acompañamientos. Cada botella SHALL tener identificador, código de barras, tramo de precio y fecha de revisión. Una tienda SHALL mostrarse solo cuando la referencia esté verificada; el sistema MUST NOT inventar botellas, precios ni disponibilidad.

#### Scenario: Estilo con botellas

- **WHEN** se recomienda un estilo
- **THEN** se muestran referencias reales del catálogo con su tramo de precio

#### Scenario: Tienda sin verificar

- **WHEN** una botella no tiene verificación de Mercadona o Lidl
- **THEN** no muestra esa tienda como disponible

#### Scenario: Catálogo desactualizado

- **WHEN** se muestra un precio orientativo
- **THEN** se indica la fecha de revisión y que el precio puede variar por añada y tienda

### Requirement: Presupuesto por tramos

El sistema SHALL organizar las botellas en seis tramos —hasta 5 €, 5–10 €, 10–25 €, 25–50 €, 50–100 € y más de 100 €— y SHALL mostrar por defecto como máximo dos botellas por estilo: la más asequible y la más alta disponible. La persona SHALL poder seleccionar un tramo para ver hasta dos opciones de ese tramo.

#### Scenario: Vista por defecto

- **WHEN** se abren las recomendaciones
- **THEN** se ve un selector con los tramos disponibles
- **AND** cada estilo muestra como máximo dos botellas, cubriendo el rango de precio

#### Scenario: Tramo seleccionado

- **WHEN** la persona elige un tramo
- **THEN** se muestran hasta dos botellas de ese tramo para el estilo recomendado

#### Scenario: Tramos altos

- **WHEN** la persona elige 25–50 €, 50–100 € o más de 100 €
- **THEN** ve al menos una referencia premium si algún estilo visible tiene botellas en ese tramo

#### Scenario: Tramo sin referencias

- **WHEN** un tramo no tiene botellas para los estilos recomendados o para el filtro activo
- **THEN** ese tramo no se muestra en la interfaz
- **AND** se mantienen visibles los tramos que sí tienen referencias
- **AND** se ofrece otro estilo con encaje suficiente que sí tenga opciones cuando corresponda

### Requirement: Bebidas, acompañamientos y postres

El sistema SHALL recomendar vinos, cervezas, sidras, cócteles clásicos y bebidas sin alcohol. SHALL separar los acompañamientos de los postres y SHALL obtener ambos de las recetas de la biblioteca de la persona. SHALL ofrecer siempre una sección sin alcohol con al menos una cerveza 0,0, un refresco y otra alternativa, además de la mejor opción sin alcohol del perfil, y SHALL permitir ocultar las opciones alcohólicas. Si ninguna receta encaja, MUST NOT inventar ni forzar una sugerencia.

#### Scenario: Opción sin alcohol

- **WHEN** se muestran recomendaciones
- **THEN** hay una sección sin alcohol con al menos una cerveza 0,0, un refresco y otra alternativa

#### Scenario: Ocultar alcohol

- **WHEN** la persona activa «Ocultar alcohol»
- **THEN** las bebidas alcohólicas desaparecen de la lista
- **AND** se mantienen las opciones sin alcohol y los acompañamientos

#### Scenario: Acompañamientos de recetas propias

- **WHEN** la persona abre la pestaña de acompañamientos
- **THEN** ve recetas de su biblioteca que pueden funcionar como guarnición, pan, ensalada o salsa
- **AND** cada una explica su encaje y enlaza a la receta original

#### Scenario: Postres separados

- **WHEN** la persona abre la pestaña de postres
- **THEN** ve solo recetas dulces o de categoría postre de su biblioteca
- **AND** no se mezclan con los acompañamientos salados

#### Scenario: Sin recetas que encajen

- **WHEN** ninguna receta de la biblioteca supera el umbral para acompañamiento o postre
- **THEN** la pestaña correspondiente queda vacía con una explicación
- **AND** no se inventa ni se fuerza una sugerencia

#### Scenario: Consumo responsable

- **WHEN** se muestran bebidas alcohólicas
- **THEN** se muestra un aviso de consumo responsable y de venta solo a mayores de edad

### Requirement: Imágenes de botella

Cada botella SHALL mostrar una foto real obtenida por su código de barras o, si no está disponible, una ilustración propia de Konda por tipo de bebida. La imagen SHALL incluir atribución cuando provenga de un banco y MUST NOT dejar un hueco roto.

#### Scenario: Foto disponible

- **WHEN** la botella tiene una foto verificable
- **THEN** se muestra con su atribución y licencia

#### Scenario: Foto ausente

- **WHEN** no hay foto o el servicio no responde
- **THEN** se muestra la ilustración de respaldo del tipo de bebida

#### Scenario: Error de imagen

- **WHEN** la foto falla al cargar
- **THEN** se sustituye por la ilustración sin romper la tarjeta ni el layout

### Requirement: Generación automática y persistencia

Las recomendaciones SHALL generarse automáticamente al abrir una receta sin recomendaciones cuando la persona tenga clave de IA, usando su sesión, y SHALL guardarse por receta e idioma junto con la versión del catálogo. Mientras se generan SHALL mostrarse un skeleton. Sin clave, el bloque SHALL explicar cómo configurarla y MUST NOT llamar al proveedor. La persona SHALL poder regenerarlas sin pulsar un botón de generación inicial.

#### Scenario: Sin clave

- **WHEN** una persona sin clave abre el bloque
- **THEN** ve el aviso con enlace a Ajustes y no se realiza ninguna llamada

#### Scenario: Generación correcta

- **WHEN** una persona con clave abre una receta sin recomendaciones
- **THEN** se generan automáticamente, se guardan y se muestran sin recargar la receta
- **AND** mientras cargan se muestra un skeleton
- **AND** no hace falta pulsar «Generar»

#### Scenario: Regeneración

- **WHEN** una persona regenera las recomendaciones
- **THEN** se sustituyen las anteriores para esa receta e idioma
- **AND** se conserva la fecha de la nueva generación

#### Scenario: Receta antigua

- **WHEN** una receta guardada antes de este cambio abre el bloque
- **THEN** puede generar recomendaciones igualmente

### Requirement: Presentación y accesibilidad

El bloque SHALL integrarse en el detalle sin desplazar ni ocultar el resto de la receta, con pestañas de bebidas, acompañamientos y postres, perfil visible, controles de presupuesto y tienda, y estados de carga y error. Los motivos SHALL presentarse como un párrafo detallado, no como una lista de puntos. Solo SHALL mostrarse los tramos con referencias. Todos los controles SHALL funcionar con teclado y el bloque SHALL adaptarse desde 320 px sin desbordamiento horizontal.

#### Scenario: Navegación por teclado

- **WHEN** una persona recorre el bloque con Tab
- **THEN** puede cambiar de pestaña, abrir un tramo y activar filtros con el teclado
- **AND** el foco es visible

#### Scenario: Estado de carga

- **WHEN** se están generando las recomendaciones
- **THEN** se muestra un skeleton sin mover el contenido ya visible

#### Scenario: Error del proveedor

- **WHEN** la generación falla
- **THEN** el bloque muestra un error accionable y permite reintentar
- **AND** el resto de la receta sigue disponible

#### Scenario: Idioma

- **WHEN** la interfaz está en inglés
- **THEN** las etiquetas, motivos y avisos se muestran en inglés
- **AND** los nombres de bodegas y denominaciones se mantienen en su forma original
