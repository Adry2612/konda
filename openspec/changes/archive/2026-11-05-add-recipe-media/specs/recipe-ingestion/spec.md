# Spec Delta

## ADDED Requirements

### Requirement: Vídeo durante la revisión del borrador

La revisión del borrador SHALL mostrar el vídeo del que se extrajo la receta para contrastarla antes de guardarla, adaptando la composición al formato del vídeo.

#### Scenario: Short o vídeo vertical

- **WHEN** la receta proviene de un Short o de un vídeo vertical
- **THEN** el reproductor se coloca en una columna lateral junto al contenido en pantallas anchas
- **AND** se limita su anchura en pantallas pequeñas

#### Scenario: Vídeo horizontal

- **WHEN** la receta proviene de un vídeo horizontal
- **THEN** el reproductor ocupa el ancho disponible sobre el contenido, como en el detalle de la receta

#### Scenario: Receta de texto

- **WHEN** la receta se captura como texto
- **THEN** la revisión no muestra reproductor
