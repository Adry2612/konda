# Spec Delta

## Purpose

Define el armazón visual y lingüístico común de Konda: navegación, tema dark editorial, tipografía, iconografía y conmutación de idioma sobre los que se construyen el resto de capacidades.

## ADDED Requirements

### Requirement: Tema dark editorial

Toda la interfaz SHALL usar el tema oscuro por defecto con fondo carbón, superficies apenas más claras, texto blanco roto y un único acento carmesí reservado para estados activos, alertas y la firma de marca.

#### Scenario: Contraste de texto

- **WHEN** se revisa cualquier texto sobre su superficie
- **THEN** el contraste cumple el nivel AA de WCAG para texto normal

#### Scenario: Uso del acento

- **WHEN** se recorre la interfaz
- **THEN** el carmesí aparece solo en elementos con significado —estado activo, aviso, sello— y nunca como fondo de secciones completas

### Requirement: Jerarquía tipográfica

La interfaz SHALL combinar una sans de sistema para cuerpo y controles, una monoespaciada para métricas, tiempos y unidades, y una serif editorial para títulos de impacto, y MUST NOT usar Inter, Roboto ni Open Sans.

#### Scenario: Métricas y tiempos

- **WHEN** se muestran tiempos de cocción, cantidades o etiquetas técnicas
- **THEN** se componen en la familia monoespaciada

#### Scenario: Título principal de una vista

- **WHEN** se muestra el encabezado de la biblioteca o del Service Mode
- **THEN** usa la familia serif editorial con interletraje cerrado y altura de línea ajustada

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

El sistema SHALL ofrecer una navegación persistente hacia Biblioteca, Despensa y Ajustes que indique la sección activa, funcione con teclado y se adapte a pantallas pequeñas sin ocultar accesos esenciales.

#### Scenario: Sección activa

- **WHEN** una persona está en la despensa
- **THEN** el elemento de navegación de despensa aparece como activo y los demás como inactivos

#### Scenario: Navegación por teclado

- **WHEN** una persona recorre la navegación con Tab y activa un elemento con Intro
- **THEN** el foco es visible en todo momento y la sección correspondiente se abre

#### Scenario: Pantalla pequeña

- **WHEN** la ventana se reduce al ancho de un móvil
- **THEN** la navegación sigue dando acceso a las tres secciones sin desbordar horizontalmente

### Requirement: Movimiento sobrio y respeto a la preferencia de movimiento reducido

Las animaciones SHALL limitarse a transformaciones y opacidad, con transiciones breves, y MUST desactivarse cuando el sistema operativo indique movimiento reducido.

#### Scenario: Entrada de contenido

- **WHEN** una vista aparece por primera vez
- **THEN** sus bloques entran con un desplazamiento corto y un fundido, sin rebotes ni efectos llamativos

#### Scenario: Movimiento reducido activado

- **WHEN** la preferencia de movimiento reducido está activa
- **THEN** el contenido aparece en su posición final sin animación de entrada

### Requirement: Marca Konda

El sistema SHALL mostrar la marca Konda con el kanji 献 como sello de firma en el armazón principal, acompañado de una etiqueta accesible que lo identifique.

#### Scenario: Sello en el encabezado

- **WHEN** se muestra el encabezado de la aplicación
- **THEN** aparece el sello con el kanji 献 y su etiqueta accesible "Konda"

#### Scenario: Sello decorativo repetido

- **WHEN** el sello se usa como elemento meramente decorativo en una tarjeta o estado vacío
- **THEN** se oculta a las tecnologías de asistencia para no duplicar la marca
