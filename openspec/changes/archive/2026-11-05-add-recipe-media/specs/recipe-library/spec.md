# Spec Delta

## ADDED Requirements

### Requirement: Reproducción del vídeo de origen

La pantalla de una receta SHALL permitir reproducir el vídeo del que se extrajo, cuando exista, sin salir de la aplicación, y SHALL ofrecer el enlace externo como alternativa.

#### Scenario: Receta de YouTube

- **WHEN** una persona abre una receta cuyo origen es un vídeo de YouTube
- **THEN** la pantalla muestra un reproductor integrado con el vídeo correspondiente
- **AND** mantiene un enlace para abrirlo en YouTube

#### Scenario: Receta de texto

- **WHEN** una persona abre una receta que se capturó como texto
- **THEN** la pantalla no muestra reproductor y conserva la indicación de que el origen es texto

#### Scenario: URL de origen no reconocible

- **WHEN** la URL guardada no permite derivar un identificador de vídeo
- **THEN** la pantalla no muestra un reproductor roto y mantiene el enlace externo

#### Scenario: Privacidad del reproductor

- **WHEN** se muestra el reproductor
- **THEN** usa el dominio sin cookies de YouTube y se identifica con un título accesible

### Requirement: Miniatura del vídeo en el listado

Las tarjetas de la biblioteca SHALL mostrar la miniatura del vídeo de origen cuando exista, y SHALL mantener una presentación íntegra cuando la receta provenga de texto.

#### Scenario: Receta con vídeo

- **WHEN** la biblioteca muestra una receta extraída de un vídeo
- **THEN** la tarjeta incluye la miniatura del vídeo con un texto alternativo que nombra la receta

#### Scenario: Receta de texto

- **WHEN** la biblioteca muestra una receta que no tiene vídeo
- **THEN** la tarjeta se muestra sin hueco de imagen y conserva título, tiempo y etiquetas

#### Scenario: Miniatura no disponible

- **WHEN** la imagen del vídeo no se puede cargar
- **THEN** la tarjeta no muestra un icono de imagen rota y sigue siendo legible
