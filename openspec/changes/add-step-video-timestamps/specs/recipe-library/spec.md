# Spec Delta

## ADDED Requirements

### Requirement: Marca de tiempo por paso persistida

El sistema SHALL guardar la marca de tiempo de vídeo de cada paso de una receta extraída de un vídeo y SHALL devolverla en el detalle de la receta junto con la instrucción, la duración y las temperaturas del paso.

#### Scenario: Receta guardada con marcas

- **WHEN** una persona guarda una receta extraída de un vídeo con marcas de tiempo por paso
- **THEN** el detalle devuelve cada paso con su marca de tiempo

#### Scenario: Receta sin marcas

- **WHEN** una receta se guarda sin marcas de tiempo (fuente sin tiempos)
- **THEN** el detalle devuelve cada paso con la marca nula sin romper la receta
