# Spec Delta

## ADDED Requirements

### Requirement: Límites de anotación y alias seguros

La anotación SHALL respetar los límites de palabra y MUST NOT marcar un término cuando forme parte de un compuesto unido por guion, apóstrofo o guion bajo, ni cuando esté pegado a letras o números. Las marcas y nombres propios de una lista explícita SHALL quedar fuera de la anotación. Los alias SHALL ser formas inequívocas del término y MUST NOT coincidir con palabras comunes no culinarias sin una protección explícita.

#### Scenario: Marca con guion

- **WHEN** el texto contiene «Coca-Cola»
- **THEN** ninguna parte de la marca se anota
- **AND** «cola» no abre la definición de «colar»

#### Scenario: Marca con espacio

- **WHEN** el texto contiene «Coca Cola»
- **THEN** «cola» no se anota como forma de «colar»

#### Scenario: Compuesto unido

- **WHEN** el texto contiene un compuesto como «coca_cola» o «cola-de-caballo»
- **THEN** el término interior no se anota

#### Scenario: Término con puntuación normal

- **WHEN** el texto contiene «colar, luego servir»
- **THEN** «colar» se anota y conserva la puntuación original

#### Scenario: Alias ambiguo retirado

- **WHEN** el texto usa «cola» como sustantivo común
- **THEN** no se anota como forma de «colar»

#### Scenario: Alias inequívoco conservado

- **WHEN** el texto contiene «colado» o «colada»
- **THEN** se anotan como formas de «colar»

### Requirement: Cobertura de términos clásicos

El catálogo SHALL incluir `mirepoix`, `macedonia`, `batonnet`, `tourné` y `paysanne`, con término, alias y definición en español e inglés. `mirapoix` SHALL reconocerse como alias de `mirepoix`.

#### Scenario: Mirepoix

- **WHEN** una receta usa «mirepoix»
- **THEN** el término se anota y muestra su definición
- **AND** la definición explica la mezcla de cebolla, zanahoria y apio

#### Scenario: Falta ortográfica habitual

- **WHEN** una receta usa «mirapoix»
- **THEN** se anota como `mirepoix` y muestra la misma definición

#### Scenario: Cortes clásicos

- **WHEN** una receta usa «macedonia», «batonnet», «tourné» o «paysanne»
- **THEN** cada término se anota con su definición

#### Scenario: Interfaz en inglés

- **WHEN** la interfaz está en inglés y el texto usa el término inglés de una entrada nueva
- **THEN** se anota y muestra la definición en inglés

#### Scenario: Sin vídeo obligatorio

- **WHEN** una entrada nueva no tiene vídeo de ejemplo
- **THEN** la entrada sigue disponible en el glosario y no muestra controles de vídeo
