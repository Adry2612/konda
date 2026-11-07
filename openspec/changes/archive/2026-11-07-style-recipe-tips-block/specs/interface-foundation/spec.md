# Spec Delta

## MODIFIED Requirements

### Requirement: Tema dark editorial

Toda la interfaz SHALL usar el tema oscuro por defecto con fondo carbón, superficies apenas más claras, texto blanco roto y un único acento carmesí reservado para estados activos, alertas, la firma de marca y el bloque de consejos de receta. El carmesí MUST NOT usarse como fondo de otras secciones completas.

#### Scenario: Contraste de texto

- **WHEN** se revisa cualquier texto sobre su superficie
- **THEN** el contraste cumple el nivel AA de WCAG para texto normal

#### Scenario: Uso del acento

- **WHEN** se recorre la interfaz
- **THEN** el carmesí aparece solo en elementos con significado —estado activo, aviso, sello o bloque de consejos— y nunca como fondo de otras secciones completas

## ADDED Requirements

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
