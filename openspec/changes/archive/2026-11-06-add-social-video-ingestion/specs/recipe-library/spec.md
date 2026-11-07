# Spec Delta

## MODIFIED Requirements

### Requirement: Reproducción del vídeo de origen

La pantalla de una receta SHALL permitir reproducir el vídeo del que se extrajo, cuando exista, sin salir de la aplicación, y SHALL ofrecer el enlace externo como alternativa. Para TikTok SHALL usar el embed oficial cuando la plataforma lo permita. Para Instagram SHALL reproducir el archivo público con un reproductor nativo y, si no se puede resolver o cargar, SHALL ofrecer el enlace externo.

#### Scenario: Receta de YouTube

- **WHEN** una persona abre una receta cuyo origen es un vídeo de YouTube
- **THEN** la pantalla muestra un reproductor integrado con el vídeo correspondiente
- **AND** mantiene un enlace para abrirlo en YouTube

#### Scenario: Receta de TikTok

- **WHEN** una persona abre una receta cuyo origen es un vídeo de TikTok
- **THEN** la pantalla muestra el embed oficial de TikTok en formato vertical
- **AND** mantiene un enlace para abrirlo en TikTok

#### Scenario: Receta de Instagram

- **WHEN** una persona abre una receta cuyo origen es una publicación o un reel de Instagram
- **THEN** la pantalla reproduce el vídeo con un reproductor nativo en formato vertical, sin la tarjeta de perfil, likes y pie del embed
- **AND** mantiene un enlace para abrirlo en Instagram

#### Scenario: Vídeo de Instagram no disponible

- **WHEN** el archivo del vídeo de Instagram no se puede resolver o cargar
- **THEN** la pantalla no muestra un reproductor roto y conserva el enlace externo al vídeo

#### Scenario: Embed no disponible

- **WHEN** la plataforma no permite construir un embed para la URL guardada
- **THEN** la pantalla no muestra un reproductor roto y conserva el enlace externo al vídeo

#### Scenario: Receta de texto

- **WHEN** una persona abre una receta que se capturó como texto
- **THEN** la pantalla no muestra reproductor y conserva la indicación de que el origen es texto

#### Scenario: URL de origen no reconocible

- **WHEN** la URL guardada no permite derivar un identificador de vídeo
- **THEN** la pantalla no muestra un reproductor roto y mantiene el enlace externo

#### Scenario: Privacidad del reproductor

- **WHEN** se muestra el reproductor
- **THEN** YouTube usa el dominio sin cookies, TikTok usa su embed oficial e Instagram reproduce el archivo público servido por la plataforma
- **AND** el reproductor se identifica con un título accesible

### Requirement: Miniatura del vídeo en el listado

Las tarjetas de la biblioteca SHALL mostrar la miniatura del vídeo de origen cuando exista, incluida la de TikTok e Instagram, y SHALL mantener una presentación íntegra cuando la receta provenga de texto o no haya miniatura.

#### Scenario: Receta con vídeo

- **WHEN** la biblioteca muestra una receta extraída de un vídeo de YouTube
- **THEN** la tarjeta incluye la miniatura del vídeo con un texto alternativo que nombra la receta

#### Scenario: Receta de TikTok o Instagram

- **WHEN** la biblioteca muestra una receta extraída de TikTok o Instagram
- **THEN** la tarjeta incluye la miniatura de la fuente con un texto alternativo que nombra la receta

#### Scenario: Receta de texto

- **WHEN** la biblioteca muestra una receta que no tiene vídeo
- **THEN** la tarjeta se muestra sin hueco de imagen y conserva título, tiempo y etiquetas

#### Scenario: Miniatura no disponible

- **WHEN** la imagen del vídeo no se puede cargar
- **THEN** la tarjeta no muestra un icono de imagen rota y sigue siendo legible
