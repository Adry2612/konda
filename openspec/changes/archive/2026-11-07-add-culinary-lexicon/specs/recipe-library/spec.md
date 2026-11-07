# Spec Delta

## ADDED Requirements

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
