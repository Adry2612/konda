# Spec Delta

## ADDED Requirements

### Requirement: Marca de tiempo por paso en la extracción

La extracción SHALL devolver, para cada paso de una receta extraída de un vídeo, la marca de tiempo en segundos en la que el paso comienza en el vídeo cuando la fuente la proporcione, y SHALL dejarla nula cuando no la proporcione. MUST NOT inventar una marca cuando la fuente no la indique.

#### Scenario: Vídeo con subtítulos con tiempos

- **WHEN** una receta se extrae de un vídeo cuyos subtítulos traen tiempos
- **THEN** cada paso devuelve la marca de tiempo del vídeo en la que comienza

#### Scenario: Vídeo con capítulos

- **WHEN** una receta se extrae de un vídeo que trae capítulos con su tiempo de inicio
- **THEN** cada paso devuelve la marca de tiempo del capítulo en el que aparece

#### Scenario: Fuente sin marcas de tiempo

- **WHEN** una receta se extrae de una descripción, de una transcripción de audio o de un texto pegado
- **THEN** cada paso devuelve una marca de tiempo nula

#### Scenario: Marca no inventada

- **WHEN** la fuente no indica el momento de un paso
- **THEN** la extracción no asigna una marca arbitraria y deja el campo nulo
