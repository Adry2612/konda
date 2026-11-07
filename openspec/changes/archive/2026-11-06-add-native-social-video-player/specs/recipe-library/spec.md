# Spec Delta

## MODIFIED Requirements

### Requirement: Reproducción del vídeo de origen

La pantalla de una receta SHALL permitir reproducir el vídeo del que se extrajo, cuando exista, sin salir de la aplicación, y SHALL ofrecer el enlace externo como alternativa. Para TikTok e Instagram SHALL reproducir el archivo público con un reproductor nativo, con el mismo formato vertical que los Shorts, y SHALL usar el embed oficial de YouTube cuando corresponda.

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

#### Scenario: Reproductor social no disponible

- **WHEN** el archivo de TikTok o Instagram no se puede resolver o cargar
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
