# Spec Delta

## MODIFIED Requirements

### Requirement: Entradas admitidas

El sistema SHALL aceptar como origen de una receta una URL de YouTube, TikTok o Instagram, incluidos sus enlaces cortos, o un texto libre con la receta o su transcripción, y SHALL rechazar cualquier otra URL con una explicación de las alternativas disponibles.

#### Scenario: URL de YouTube válida

- **WHEN** una persona introduce una URL de `youtube.com` o `youtu.be` apuntando a un vídeo
- **THEN** el sistema inicia la extracción usando esa URL

#### Scenario: URL de TikTok válida

- **WHEN** una persona introduce una URL de `tiktok.com` apuntando a un vídeo
- **THEN** el sistema inicia la extracción usando esa URL y conserva TikTok como origen

#### Scenario: URL de Instagram válida

- **WHEN** una persona introduce una URL de `instagram.com` apuntando a una publicación o un reel
- **THEN** el sistema inicia la extracción usando esa URL y conserva Instagram como origen

#### Scenario: Enlace corto de TikTok o Instagram

- **WHEN** una persona introduce un enlace corto de TikTok o Instagram
- **THEN** el sistema lo resuelve a la URL canónica antes de extraer la receta
- **AND** guarda la URL canónica como origen

#### Scenario: El vídeo directo está bloqueado

- **WHEN** el proveedor deniega la URL del vídeo y el vídeo tiene transcripción
- **THEN** el sistema obtiene la transcripción y extrae la receta sin pedírsela a la persona
- **AND** conserva la URL del vídeo como origen

#### Scenario: URL de una red social no soportada

- **WHEN** una persona introduce una URL de una plataforma distinta de YouTube, TikTok o Instagram
- **THEN** el sistema no intenta descargarla y explica que puede pegar la receta o su transcripción como texto

#### Scenario: Texto demasiado corto

- **WHEN** una persona envía un texto sin contenido suficiente para identificar un plato y sus pasos
- **THEN** el sistema lo rechaza antes de llamar al proveedor y pide más detalle

### Requirement: Obtención de la transcripción de un vídeo

El sistema SHALL obtener la transcripción de un vídeo admitido usando primero sus subtítulos, después su descripción y, si no hay texto utilizable, transcribiendo el audio con el proveedor de IA. Para YouTube SHALL preferir la pista original del audio y probar pistas alternativas cuando una falle.

#### Scenario: Idioma declarado incorrecto

- **WHEN** los metadatos declaran un idioma distinto del hablado pero existe una pista original en otro idioma
- **THEN** el sistema usa la pista original y extrae la receta sin intervención de la persona

#### Scenario: Varias pistas disponibles

- **WHEN** el vídeo ofrece la pista original y traducciones automáticas
- **THEN** el sistema elige la pista original antes que cualquier traducción

#### Scenario: Una pista falla al descargarse

- **WHEN** la pista elegida devuelve un error de límite de peticiones o no se puede descargar
- **THEN** el sistema prueba la siguiente pista candidata y continúa la extracción
- **AND** no muestra un error si alguna candidata produce texto utilizable

#### Scenario: Vídeo sin subtítulos

- **WHEN** el vídeo no tiene transcripción utilizable pero su descripción contiene la receta
- **THEN** el sistema extrae la receta a partir de la descripción y conserva la URL del vídeo como origen

#### Scenario: Vídeo sin subtítulos ni descripción

- **WHEN** el vídeo no ofrece texto aprovechable
- **THEN** el sistema descarga el audio o el archivo muxado y lo transcribe con el proveedor de IA
- **AND** continúa la extracción con esa transcripción

#### Scenario: Vídeo de TikTok o Instagram sin texto

- **WHEN** un vídeo de TikTok o Instagram no tiene subtítulos ni una descripción con la receta
- **THEN** el sistema transcribe el audio con el proveedor de IA usando la clave de la persona
- **AND** conserva la URL canónica como origen

#### Scenario: La transcripción de audio falla

- **WHEN** la descarga del audio o la transcripción con el proveedor falla
- **THEN** el sistema explica el motivo y ofrece pegar el texto de la receta
- **AND** no guarda ningún borrador

#### Scenario: Sin ninguna vía utilizable

- **WHEN** ni la transcripción, ni la descripción, ni el audio permiten extraer la receta
- **THEN** el sistema explica el motivo y ofrece pegar el texto de la receta
- **AND** no guarda ningún borrador

### Requirement: Causas de fallo de transcripción diferenciadas

El sistema SHALL distinguir los fallos de la fuente (límite de peticiones, herramienta local ausente, vídeo privado o eliminado, login requerido) de los fallos de la transcripción de audio (proveedor no disponible o tiempo agotado), y SHALL ofrecer en cada caso la acción siguiente adecuada.

#### Scenario: YouTube limita la descarga

- **WHEN** todas las pistas de transcripción fallan por límite de peticiones del servicio
- **THEN** el sistema distingue este caso del vídeo sin subtítulos y sugiere reintentar más tarde o pegar el texto

#### Scenario: Herramienta de transcripción ausente

- **WHEN** el sistema no dispone de la herramienta que obtiene la transcripción o el audio
- **THEN** el sistema lo indica como problema de configuración local y ofrece pegar el texto
- **AND** no presenta el fallo como un problema del vídeo

#### Scenario: Vídeo no disponible

- **WHEN** el vídeo es privado, ha sido eliminado o no admite acceso
- **THEN** el sistema lo indica y permite probar con otra URL o pegar el texto

#### Scenario: Instagram pide iniciar sesión

- **WHEN** Instagram exige login o cookies para acceder al contenido
- **THEN** el sistema lo indica como limitación de la plataforma y ofrece pegar el texto de la receta
- **AND** no lo presenta como un fallo de la clave de IA

#### Scenario: La transcripción de audio falla

- **WHEN** el proveedor de IA no puede transcribir el audio por tiempo agotado o falta de disponibilidad
- **THEN** el sistema lo indica, permite reintentar y ofrece pegar el texto de la receta
- **AND** no guarda ningún borrador

### Requirement: Progreso visible durante la extracción

El sistema SHALL mostrar, mientras procesa una captura, un estado de progreso con la etapa en curso y una barra que avance según las etapas realmente completadas, sin declarar la finalización antes de recibir el resultado; cuando haga falta transcribir audio, SHALL mostrar una etapa específica.

#### Scenario: Extracción en curso

- **WHEN** una persona envía un vídeo o un texto y la extracción sigue en marcha
- **THEN** la interfaz muestra una escena ilustrada, el nombre de la etapa actual y una barra de progreso
- **AND** la barra no alcanza el final hasta que llega la respuesta

#### Scenario: Cambio de etapa

- **WHEN** la extracción pasa de buscar la transcripción a estructurar la receta
- **THEN** la escena, el texto y la barra reflejan la nueva etapa

#### Scenario: Transcripción de audio

- **WHEN** el vídeo no tiene subtítulos ni descripción y el sistema transcribe el audio
- **THEN** la interfaz muestra la etapa «Transcribiendo el audio»
- **AND** la barra no alcanza el final hasta que llega la transcripción o el resultado

#### Scenario: Movimiento reducido

- **WHEN** el sistema operativo indica movimiento reducido
- **THEN** las escenas se muestran estáticas y la barra y el texto siguen comunicando el avance

#### Scenario: Fallo durante el progreso

- **WHEN** la extracción falla
- **THEN** el progreso desaparece, se muestra el error correspondiente y se ofrece reintentar
- **AND** la interfaz no queda bloqueada

### Requirement: Errores de extracción accionables

El sistema SHALL comunicar cada fallo de extracción con una causa comprensible y una acción siguiente, sin exponer detalles internos del proveedor, incluyendo los fallos propios de TikTok e Instagram.

#### Scenario: Clave inválida o cuota agotada

- **WHEN** el proveedor rechaza la petición por credenciales o cuota
- **THEN** el sistema lo indica con un mensaje diferenciado y enlaza a los ajustes de la clave

#### Scenario: Tiempo de espera agotado

- **WHEN** la extracción supera el tiempo máximo de espera
- **THEN** el sistema informa del tiempo agotado, permite reintentar y no deja la interfaz bloqueada

#### Scenario: Vídeo sin transcripción

- **WHEN** el vídeo no tiene subtítulos disponibles o no se pueden leer
- **THEN** el sistema lo explica y ofrece pegar el texto de la receta
- **AND** no guarda ningún borrador

#### Scenario: El proveedor deniega el vídeo

- **WHEN** el proveedor rechaza la URL por permisos (403) o por una petición inválida
- **THEN** el sistema explica que puede pegar la transcripción o el texto de la receta
- **AND** ofrece cambiar a la captura por texto sin perder lo escrito
- **AND** no guarda ningún borrador

#### Scenario: Instagram requiere login

- **WHEN** Instagram no permite descargar el vídeo sin una sesión
- **THEN** el sistema muestra un mensaje específico y ofrece pegar la receta como texto
- **AND** no presenta el fallo como un vídeo inexistente

#### Scenario: Transcripción de audio fallida

- **WHEN** la transcripción del audio no se puede completar
- **THEN** el sistema lo indica, permite reintentar y ofrece pegar el texto de la receta
- **AND** no guarda ningún borrador
