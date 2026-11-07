# Spec Delta

## Purpose

Convierte una fuente caótica —un vídeo de YouTube o un texto pegado— en una receta estructurada, validada y revisable, para que después pueda guardarse y cocinarse sin volver al vídeo original.

## ADDED Requirements

### Requirement: Entradas admitidas

El sistema SHALL aceptar como origen de una receta una URL de YouTube o YouTube Shorts, o un texto libre con la receta o su transcripción, y SHALL rechazar cualquier otra URL con una explicación de las alternativas disponibles.

#### Scenario: URL de YouTube válida

- **WHEN** una persona introduce una URL de `youtube.com` o `youtu.be` apuntando a un vídeo
- **THEN** el sistema inicia la extracción usando esa URL

#### Scenario: El vídeo directo está bloqueado

- **WHEN** el proveedor deniega la URL del vídeo y el vídeo tiene transcripción
- **THEN** el sistema obtiene la transcripción y extrae la receta sin pedírsela a la persona
- **AND** conserva la URL del vídeo como origen

#### Scenario: URL de una red social no soportada

- **WHEN** una persona introduce una URL de TikTok, Instagram u otra plataforma no admitida
- **THEN** el sistema no intenta descargarla y explica que puede pegar la receta o su transcripción como texto

#### Scenario: Texto demasiado corto

- **WHEN** una persona envía un texto sin contenido suficiente para identificar un plato y sus pasos
- **THEN** el sistema lo rechaza antes de llamar al proveedor y pide más detalle

### Requirement: Normalización a una receta estructurada

La extracción SHALL producir, como mínimo, título del plato, tiempos de preparación y cocción, dificultad, ingredientes con cantidad y unidad, pasos ordenados y etiquetas de tipo de comida y tipo de plato.

#### Scenario: Extracción completa

- **WHEN** la fuente contiene información suficiente
- **THEN** el resultado incluye todos los campos obligatorios con valores utilizables
- **AND** los ingredientes sin cantidad disponible se marcan explícitamente como "al gusto" en lugar de inventar una cifra

#### Scenario: Video sin receta identificable

- **WHEN** la fuente no describe un plato ni un procedimiento culinario
- **THEN** el sistema informa de que no se pudo extraer una receta y no genera un borrador

#### Scenario: Macros y etiquetas estimadas

- **WHEN** el resultado incluye macronutrientes o etiquetas inferidas
- **THEN** se presentan identificados como estimaciones y no como datos medidos

### Requirement: Validación del resultado antes de guardar

El sistema SHALL validar la estructura de la receta extraída y MUST NOT guardar ni parcialmente una receta que no cumpla el esquema obligatorio.

#### Scenario: Resultado incompleto

- **WHEN** el proveedor devuelve una receta sin ingredientes o sin pasos
- **THEN** el sistema descarta ese resultado, informa del problema y permite reintentar
- **AND** no crea ningún registro en la biblioteca

#### Scenario: Resultado fuera de formato

- **WHEN** el proveedor devuelve texto que no respeta la estructura esperada
- **THEN** el sistema lo trata como un fallo de extracción y no lo muestra como receta válida

### Requirement: Revisión antes de persistir

El sistema SHALL mostrar el borrador extraído para que la persona lo revise y confirme antes de incorporarlo a su biblioteca, y SHALL permitir descartarlo sin dejar rastro.

#### Scenario: Confirmación del borrador

- **WHEN** una persona revisa el borrador y confirma guardarlo
- **THEN** la receta se guarda asociada a su cuenta y aparece en la biblioteca

#### Scenario: Descarte del borrador

- **WHEN** una persona descarta el borrador
- **THEN** el sistema vuelve a la pantalla de captura sin guardar nada

### Requirement: Detección de recetas duplicadas

El sistema SHALL avisar cuando la URL de origen de una receta ya está guardada por la misma persona y SHALL ofrecer abrir la existente en lugar de duplicarla.

#### Scenario: URL ya guardada

- **WHEN** una persona inicia una extracción desde una URL que ya tiene guardada
- **THEN** el sistema lo advierte antes de llamar al proveedor y ofrece abrir la receta existente

#### Scenario: Duplicado confirmado

- **WHEN** una persona decide continuar pese al aviso
- **THEN** el sistema crea una receta nueva y conserva la anterior sin modificarla

### Requirement: Errores de extracción accionables

El sistema SHALL comunicar cada fallo de extracción con una causa comprensible y una acción siguiente, sin exponer detalles internos del proveedor.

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
