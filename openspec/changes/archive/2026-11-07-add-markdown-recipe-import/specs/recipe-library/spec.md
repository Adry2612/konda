# Spec Delta

## MODIFIED Requirements

### Requirement: Reproducción del vídeo de origen

La pantalla de una receta SHALL permitir reproducir el vídeo del que se extrajo, cuando exista, sin salir de la aplicación, y SHALL ofrecer el enlace externo como alternativa. Para TikTok e Instagram SHALL reproducir el archivo público con un reproductor nativo, con el mismo formato vertical que los Shorts, y SHALL usar el embed oficial de YouTube cuando corresponda. Cuando la receta no tenga vídeo pero sí portada, SHALL mostrar la portada en el mismo espacio reservado al reproductor, sin controles ni enlace externo.

#### Scenario: Receta de YouTube

- **WHEN** una persona abre una receta cuyo origen es un vídeo de YouTube
- **THEN** la pantalla muestra un reproductor integrado con el vídeo correspondiente
- **AND** mantiene un enlace para abrirlo en YouTube

#### Scenario: Receta de TikTok

- **WHEN** una persona abre una receta cuyo origen es un vídeo de TikTok
- **THEN** la pantalla reproduce el vídeo con un reproductor nativo en formato vertical, sin la interfaz del embed de TikTok
- **AND** mantiene un enlace para abrirlo en TikTok

#### Scenario: Receta de Instagram

- **WHEN** una persona abre una receta cuyo origen es una publicación o un reel de Instagram
- **THEN** la pantalla reproduce el vídeo con un reproductor nativo en formato vertical, sin la tarjeta de perfil, likes y pie del embed
- **AND** mantiene un enlace para abrirlo en Instagram

#### Scenario: Receta sin vídeo con portada

- **WHEN** una persona abre una receta sin vídeo de origen pero con portada
- **THEN** la pantalla muestra la portada en el espacio que ocuparía el reproductor
- **AND** no muestra controles de reproducción ni un enlace externo de vídeo

#### Scenario: Reproductor social no disponible

- **WHEN** el archivo de TikTok o Instagram no se puede resolver o cargar
- **THEN** la pantalla no muestra un reproductor roto y conserva el enlace externo al vídeo

#### Scenario: Embed no disponible

- **WHEN** la plataforma no permite construir un embed para la URL guardada
- **THEN** la pantalla no muestra un reproductor roto y conserva el enlace externo al vídeo

#### Scenario: Vídeo de Instagram no disponible

- **WHEN** el archivo del vídeo de Instagram no se puede resolver o cargar
- **THEN** la pantalla no muestra un reproductor roto y conserva el enlace externo al vídeo

#### Scenario: Formato vertical unificado

- **WHEN** el vídeo de origen es vertical
- **THEN** los Shorts, los vídeos de TikTok y los de Instagram usan el mismo contenedor 9:16
- **AND** los vídeos horizontales usan 16:9

#### Scenario: Controles del reproductor social

- **WHEN** se muestra un reproductor nativo de TikTok o Instagram
- **THEN** ofrece play/pausa central, progreso, tiempo, silencio, velocidad de reproducción, pantalla completa y enlace externo con controles accesibles
- **AND** los controles se ocultan mientras el vídeo se reproduce y aparecen al pasar el ratón, al enfocar o al pausar
- **AND** la miniatura de la receta se usa como póster mientras carga el vídeo

#### Scenario: Receta de texto

- **WHEN** una persona abre una receta que se capturó como texto
- **THEN** la pantalla no muestra reproductor y conserva la indicación de que el origen es texto

#### Scenario: URL de origen no reconocible

- **WHEN** la URL guardada no permite derivar un identificador de vídeo
- **THEN** la pantalla no muestra un reproductor roto y mantiene el enlace externo

#### Scenario: Privacidad del reproductor

- **WHEN** se muestra el reproductor
- **THEN** YouTube usa el dominio sin cookies y TikTok e Instagram reproducen el archivo público servido por la plataforma
- **AND** el reproductor se identifica con un título accesible

### Requirement: Miniatura del vídeo en el listado

Las tarjetas de la biblioteca SHALL mostrar la miniatura del vídeo de origen o, cuando no haya vídeo, la portada de la receta. SHALL mantener una presentación íntegra cuando no haya ninguna de las dos.

#### Scenario: Receta con vídeo

- **WHEN** la biblioteca muestra una receta extraída de un vídeo de YouTube
- **THEN** la tarjeta incluye la miniatura del vídeo con un texto alternativo que nombra la receta

#### Scenario: Receta de TikTok o Instagram

- **WHEN** la biblioteca muestra una receta extraída de TikTok o Instagram
- **THEN** la tarjeta incluye la miniatura de la fuente con un texto alternativo que nombra la receta

#### Scenario: Receta con portada importada

- **WHEN** la biblioteca muestra una receta sin vídeo que tiene portada
- **THEN** la tarjeta incluye la portada con un texto alternativo que nombra la receta

#### Scenario: Receta de texto

- **WHEN** la biblioteca muestra una receta que no tiene vídeo ni portada
- **THEN** la tarjeta se muestra sin hueco de imagen y conserva título, tiempo y etiquetas

#### Scenario: Miniatura no disponible

- **WHEN** la imagen del vídeo o la portada no se puede cargar
- **THEN** la tarjeta no muestra un icono de imagen rota y sigue siendo legible
