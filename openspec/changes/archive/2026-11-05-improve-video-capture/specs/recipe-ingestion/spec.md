# Spec Delta

## ADDED Requirements

### Requirement: Obtención de la transcripción de un vídeo

El sistema SHALL obtener la transcripción de un vídeo de YouTube eligiendo la pista original del audio (`*-orig`) cuando exista, sin fiarse del idioma declarado en los metadatos, y SHALL probar pistas alternativas cuando una descarga falle. Si no hay transcripción legible, SHALL recurrir a la descripción del vídeo y, después, al vídeo directo.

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
- **THEN** el sistema intenta el vídeo directo con el proveedor antes de darse por vencido

#### Scenario: Sin ninguna vía utilizable

- **WHEN** ni la transcripción, ni la descripción, ni el vídeo directo permiten extraer la receta
- **THEN** el sistema explica el motivo y ofrece pegar el texto de la receta
- **AND** no guarda ningún borrador

### Requirement: Progreso visible durante la extracción

El sistema SHALL mostrar, mientras procesa una captura, un estado de progreso con la etapa en curso y una barra que avance según las etapas realmente completadas, sin declarar la finalización antes de recibir el resultado.

#### Scenario: Extracción en curso

- **WHEN** una persona envía un vídeo o un texto y la extracción sigue en marcha
- **THEN** la interfaz muestra una escena ilustrada, el nombre de la etapa actual y una barra de progreso
- **AND** la barra no alcanza el final hasta que llega la respuesta

#### Scenario: Cambio de etapa

- **WHEN** la extracción pasa de buscar la transcripción a estructurar la receta
- **THEN** la escena, el texto y la barra reflejan la nueva etapa

#### Scenario: Movimiento reducido

- **WHEN** el sistema operativo indica movimiento reducido
- **THEN** las escenas se muestran estáticas y la barra y el texto siguen comunicando el avance

#### Scenario: Fallo durante el progreso

- **WHEN** la extracción falla
- **THEN** el progreso desaparece, se muestra el error correspondiente y se ofrece reintentar
- **AND** la interfaz no queda bloqueada

### Requirement: Causas de fallo de transcripción diferenciadas

El sistema SHALL distinguir los fallos propios de la transcripción (límite de peticiones del servicio, herramienta local ausente y vídeo no disponible) de un vídeo sin contenido aprovechable, y SHALL ofrecer en cada caso la acción siguiente adecuada.

#### Scenario: YouTube limita la descarga

- **WHEN** todas las pistas de transcripción fallan por límite de peticiones del servicio
- **THEN** el sistema distingue este caso del vídeo sin subtítulos y sugiere reintentar más tarde o pegar el texto

#### Scenario: Herramienta de transcripción ausente

- **WHEN** el sistema no dispone de la herramienta que obtiene la transcripción
- **THEN** el sistema lo indica como problema de configuración local y ofrece pegar el texto
- **AND** no presenta el fallo como un problema del vídeo

#### Scenario: Vídeo no disponible

- **WHEN** el vídeo es privado, ha sido eliminado o no admite acceso
- **THEN** el sistema lo indica y permite probar con otra URL o pegar el texto

### Requirement: Disponibilidad del modelo de IA

La extracción SHALL usar el modelo configurado con un nivel de razonamiento adecuado para una tarea estructurada y SHALL completarse dentro de un tiempo de espera acotado. Si el modelo no responde, se satura o deja de existir, SHALL probar una cadena de modelos estables antes de fallar.

#### Scenario: Modelo retirado

- **WHEN** el modelo configurado responde que ya no está disponible para nuevas cuentas
- **THEN** el sistema prueba el siguiente modelo estable de la cadena
- **AND** completa la extracción sin que la persona cambie la configuración

#### Scenario: Tiempo de espera agotado en un modelo

- **WHEN** un modelo no responde dentro del tiempo acotado
- **THEN** el sistema pasa al siguiente modelo de la cadena en lugar de abandonar la extracción

#### Scenario: Ningún modelo responde

- **WHEN** ningún modelo de la cadena produce una respuesta
- **THEN** el sistema lo informa como problema de configuración o de servicio, distinguiéndolo del vídeo
- **AND** permite reintentar

#### Scenario: Extracción lenta por razonamiento excesivo

- **WHEN** el modelo dedica tanto tiempo a razonar que supera el tiempo de espera
- **THEN** el sistema reduce el razonamiento para la extracción y dispone de un margen de espera mayor
- **AND** si aun así se agota, muestra el error de tiempo y permite reintentar

#### Scenario: Servicio no disponible

- **WHEN** el proveedor responde que el servicio no está disponible
- **THEN** el sistema muestra un mensaje propio que invita a reintentar en unos minutos
- **AND** registra el motivo en el log sin incluir la clave
