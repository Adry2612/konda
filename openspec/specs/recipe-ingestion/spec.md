# recipe-ingestion Specification

## Purpose
Convierte una fuente caótica —un vídeo de YouTube o un texto pegado— en una receta estructurada, validada y revisable, para que después pueda guardarse y cocinarse sin volver al vídeo original.

## Requirements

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

### Requirement: Normalización a una receta estructurada

La extracción SHALL producir, como mínimo, título del plato, tiempo activo de preparación y de cocción, tiempo de espera, comensales, dificultad, ingredientes con cantidad y unidad, pasos ordenados y tres datos básicos de clasificación: tipo de cocinado, tipo de comida e ingrediente principal.

#### Scenario: Extracción completa

- **WHEN** la fuente contiene información suficiente
- **THEN** el resultado incluye todos los campos obligatorios con valores utilizables
- **AND** los ingredientes sin cantidad disponible se marcan explícitamente como "al gusto" en lugar de inventar una cifra

#### Scenario: Video sin receta identificable

- **WHEN** la fuente no describe un plato ni un procedimiento culinario
- **THEN** el sistema informa de que no se pudo extraer una receta y no genera un borrador

#### Scenario: Macros y etiquetas estimadas

- **WHEN** el resultado incluye macronutrientes o datos de clasificación inferidos
- **THEN** se presentan identificados como estimaciones y no como datos medidos

### Requirement: Tiempo activo y tiempo de espera

La extracción SHALL separar el tiempo activo (preparación y cocción con la persona o el fuego trabajando) del tiempo de espera (marinados, reposos, fermentaciones y enfriados), y el total mostrado SHALL ser solo el activo. Los tiempos son fijos: la revisión y el detalle los muestran, pero no permiten editarlos. La interfaz SHALL mostrarlos como «10 min» por debajo de una hora y como «1h 20min» a partir de una hora.

#### Scenario: Receta con marinado

- **WHEN** la fuente indica un marinado de varias horas
- **THEN** esas horas se guardan como espera y no se suman al total
- **AND** la receta indica la espera como complemento del total

#### Scenario: Tiempo no indicado

- **WHEN** la fuente no menciona un tiempo
- **THEN** el valor queda sin definir y la interfaz muestra un guion, sin inventar una cifra

#### Scenario: Formato del tiempo

- **WHEN** la interfaz muestra un tiempo activo, de preparación, de cocción, de espera o de un paso
- **THEN** usa «10 min» para menos de una hora y «1h 20min» a partir de una hora

#### Scenario: Corrección en la revisión

- **WHEN** una persona revisa el borrador
- **THEN** ve el desglose de preparación, cocción y espera y comprueba cada valor, pero no puede modificarlo

### Requirement: Comensales de la receta

Cada receta SHALL indicar para cuántas personas es. Cuando la fuente no lo diga, el sistema SHALL estimarlo y marcarlo como estimación. La revisión SHALL ajustar los comensales con botones − y +, sin campo de texto, entre 1 y 50.

#### Scenario: Comensales en la fuente

- **WHEN** el vídeo o el texto indican las raciones
- **THEN** el borrador usa esa cifra sin marcarla como estimada

#### Scenario: Comensales no indicados

- **WHEN** la fuente no dice para cuántas personas es
- **THEN** el borrador incluye una cifra estimada marcada como tal

#### Scenario: Cifra inválida

- **WHEN** la persona intenta bajar de un comensal o superar el máximo permitido
- **THEN** el botón correspondiente aparece desactivado y el valor se mantiene en el límite

### Requirement: Clasificación básica de la receta

Cada receta SHALL llevar tres datos de clasificación: tipo de cocinado, tipo de comida e ingrediente principal. Además, MAY incluir hasta cuatro etiquetas curadas conforme al requisito de etiquetas. La revisión y el detalle SHALL mostrar la clasificación como texto, sin controles para cambiarla.

#### Scenario: Receta clasificada

- **WHEN** se extrae una receta
- **THEN** incluye su tipo de cocinado (por ejemplo horno, sartén o guiso), su tipo de comida y su ingrediente principal

#### Scenario: Corrección en la revisión

- **WHEN** una persona revisa el borrador
- **THEN** ve el tipo de cocinado, el tipo de comida y el ingrediente principal como texto y no puede cambiarlos antes de guardar

#### Scenario: Etiquetas libres

- **WHEN** el modelo propone etiquetas fuera de la lista cerrada
- **THEN** se descartan y no aparecen en la revisión ni en la receta guardada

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

El sistema SHALL mostrar los borradores extraídos para que la persona los revise y confirme uno a uno antes de incorporarlos a su biblioteca, y SHALL permitir descartar cada uno sin dejar rastro.

#### Scenario: Confirmación del borrador

- **WHEN** una persona revisa un borrador y confirma guardarlo
- **THEN** la receta se guarda asociada a su cuenta y aparece en la biblioteca
- **AND** se pasa al siguiente borrador si quedan

#### Scenario: Descarte del borrador

- **WHEN** una persona descarta el borrador actual
- **THEN** no se guarda nada de ese borrador
- **AND** se pasa al siguiente si quedan, o a la pantalla de captura si era el único

#### Scenario: Cola de varias recetas

- **WHEN** la fuente produce más de un borrador
- **THEN** la revisión indica en qué posición está («Receta 2 de 3») y muestra un solo borrador a la vez
- **AND** guardar o descartar avanza al siguiente sin recargar la página

#### Scenario: Fin de la cola

- **WHEN** la persona guarda o descarta el último borrador
- **THEN** la revisión muestra un resumen con cuántas recetas se guardaron y cuántas se descartaron
- **AND** ofrece abrir la biblioteca o iniciar otra captura

#### Scenario: Guardado único

- **WHEN** la fuente produjo un solo borrador y se guarda
- **THEN** se abre el detalle de esa receta, como hasta ahora

### Requirement: Detección de recetas duplicadas

El sistema SHALL avisar cuando la URL de origen de una receta ya está guardada por la misma persona y SHALL ofrecer abrir la existente en lugar de duplicarla.

#### Scenario: URL ya guardada

- **WHEN** una persona inicia una extracción desde una URL que ya tiene guardada
- **THEN** el sistema lo advierte antes de llamar al proveedor y ofrece abrir la receta existente

#### Scenario: Duplicado confirmado

- **WHEN** una persona decide continuar pese al aviso
- **THEN** el sistema crea una receta nueva y conserva la anterior sin modificarla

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

### Requirement: Clasificación por categoría en la extracción

La extracción SHALL asignar a cada receta una categoría de plato de la lista definida y SHALL permitir corregirla antes de guardar.

#### Scenario: Asignación automática

- **WHEN** se extrae una receta de un arroz
- **THEN** el borrador incluye la categoría «arroces»
- **AND** la revisión muestra la categoría seleccionada

#### Scenario: Corrección manual

- **WHEN** una persona cambia la categoría en la revisión
- **THEN** la receta se guarda con la categoría elegida

#### Scenario: Categoría desconocida

- **WHEN** el proveedor devuelve una categoría fuera de la lista o no la devuelve
- **THEN** el borrador se rechaza o se completa con «otros» según el esquema
- **AND** nunca se guarda un valor fuera del enum

### Requirement: Orden y trazabilidad de los ingredientes

La extracción SHALL devolver los ingredientes en el orden en que aparecen por primera vez en la receta, con la inicial en mayúscula y una referencia al primer paso en el que se usan.

#### Scenario: Orden de aparición

- **WHEN** el primer paso usa cebolla y el segundo añade tomate
- **THEN** la cebolla aparece antes que el tomate en la lista de ingredientes

#### Scenario: Referencia al paso

- **WHEN** un ingrediente se usa por primera vez en el paso 3
- **THEN** el borrador guarda `firstStep: 3` para ese ingrediente
- **AND** la revisión lo muestra como «Paso 3»

#### Scenario: Referencia fuera de rango

- **WHEN** el proveedor devuelve un paso mayor que el número de pasos o menor que uno
- **THEN** la referencia se descarta y el ingrediente se guarda sin paso
- **AND** el resto de la receta se guarda con normalidad

#### Scenario: Nombre en minúsculas

- **WHEN** el proveedor devuelve «tomate» o «sal fina»
- **THEN** el ingrediente se guarda como «Tomate» y «Sal fina»
- **AND** la lista no mezcla mayúsculas y minúsculas entre ingredientes

### Requirement: Ingredientes con nombres de España

La extracción SHALL escribir los ingredientes con el vocabulario culinario de España, sustituyendo los regionalismos de otros países, y SHALL conservar el nombre original en la nota cuando cambie.

#### Scenario: Corte de carne regional

- **WHEN** la fuente nombra un «asado de tira»
- **THEN** el ingrediente se guarda con su equivalente español, costillas de ternera
- **AND** la nota conserva el nombre original

#### Scenario: Regionalismo común

- **WHEN** la fuente usa «palta», «choclo» o «frutilla»
- **THEN** el ingrediente se guarda como aguacate, maíz o fresa

#### Scenario: Nombre ya válido en España

- **WHEN** el ingrediente ya usa el nombre habitual en España
- **THEN** se guarda sin cambios y sin nota añadida

### Requirement: Revisión compacta del borrador

La revisión SHALL encabezarse con el nombre de la receta y SHALL usar la misma composición que el detalle: vídeo grande, fijo a la izquierda y centrado en vertical en escritorio, y cabecera y secciones en la columna derecha. SHALL mostrar la misma barra de tiempo, raciones y dificultad, y SHALL ordenar los ingredientes antes que los pasos y los macros al final. Cuando la lista de ingredientes sea larga, mostrará los primeros ocho y un botón «Mostrar todos» que desplegará el resto, en lugar de un bloque plegable. La acción principal SHALL ser «Guardar receta» y la secundaria «Descartar»; el resto de la pantalla coincide con el detalle. SHALL omitir el bloque de origen porque el vídeo ya está visible.

#### Scenario: Título de la revisión

- **WHEN** una persona llega a la revisión de un borrador
- **THEN** el encabezado de la página muestra el nombre de la receta, no el título de captura

#### Scenario: Revisión con vídeo

- **WHEN** el borrador proviene de un vídeo y la pantalla es ancha
- **THEN** el vídeo se muestra grande, fijo a la izquierda y centrado en vertical en el área bajo la cabecera, y todo lo demás hace scroll en la columna derecha, igual que en el detalle

#### Scenario: Acciones de la revisión

- **WHEN** una persona revisa un borrador
- **THEN** la cabecera ofrece «Guardar receta» y «Descartar» en lugar de las acciones del detalle

#### Scenario: Revisión sin vídeo

- **WHEN** el borrador proviene de un texto
- **THEN** la pantalla usa una sola columna, como el detalle sin vídeo

#### Scenario: Ingredientes antes que pasos

- **WHEN** se muestra la revisión
- **THEN** la lista de ingredientes aparece antes que los pasos y los macros después

#### Scenario: Ingredientes largos

- **WHEN** el borrador tiene más ingredientes de los que caben cómodamente
- **THEN** se muestran los primeros ocho y un botón «Mostrar todos» que despliega el resto
- **AND** el botón anuncia si la lista está expandida o contraída

#### Scenario: Sin origen

- **WHEN** se muestra la revisión
- **THEN** no aparece el bloque de origen con la URL del vídeo

### Requirement: Macros estimados a partir de los ingredientes

La extracción SHALL calcular macros estimados a partir de los ingredientes cuando la fuente no los proporcione, y SHALL marcarlos siempre como estimación.

#### Scenario: Fuente sin macros

- **WHEN** el vídeo o el texto no indican macronutrientes
- **THEN** el borrador incluye una estimación de calorías, proteínas, carbohidratos y grasas a partir de los ingredientes
- **AND** los valores se identifican como estimados

#### Scenario: Ingredientes insuficientes

- **WHEN** no hay cantidades suficientes para estimar un valor
- **THEN** ese valor se muestra como no disponible, sin inventar una cifra
- **AND** la receta se puede guardar igualmente

### Requirement: Macros por 100 g con desglose

La extracción SHALL estimar los macros por 100 g del plato terminado junto con el peso total estimado, de modo que la interfaz pueda mostrarlos por 100 g, por ración o en total, siempre identificados como estimación.

#### Scenario: Valores por 100 g

- **WHEN** la extracción calcula los macros
- **THEN** devuelve calorías, proteínas, carbohidratos y grasas por 100 g y el peso total estimado

#### Scenario: Peso no estimable

- **WHEN** no hay datos para estimar el peso total
- **THEN** los macros se muestran por 100 g y las vistas por ración y total no están disponibles

#### Scenario: Cambio de vista

- **WHEN** una persona elige ver por ración o en total
- **THEN** los valores se calculan a partir del valor por 100 g, el peso total y los comensales
- **AND** se indica qué base se está mostrando

### Requirement: Vídeo durante la revisión del borrador

La revisión del borrador SHALL mostrar el vídeo del que se extrajo la receta para contrastarla antes de guardarla, adaptando la composición al formato del vídeo.

#### Scenario: Short o vídeo vertical

- **WHEN** la receta proviene de un Short o de un vídeo vertical
- **THEN** el reproductor se coloca en una columna lateral junto al contenido en pantallas anchas
- **AND** se limita su anchura en pantallas pequeñas

#### Scenario: Vídeo horizontal

- **WHEN** la receta proviene de un vídeo horizontal
- **THEN** el reproductor ocupa el ancho disponible sobre el contenido, como en el detalle de la receta

#### Scenario: Receta de texto

- **WHEN** la receta se captura como texto
- **THEN** la revisión no muestra reproductor

### Requirement: Detección de mise en place

La extracción SHALL detectar, cuando la fuente lo incluya de forma explícita, una lista de tareas de preparación previa y guardarla como `miseEnPlace`. MUST NOT inventar tareas, MUST NOT incluirla en los pasos numerados y SHALL dejarla nula cuando la fuente no la tenga.

#### Scenario: Fuente con preparación previa

- **WHEN** la fuente dedica un bloque explícito a preparar ingredientes antes de cocinar
- **THEN** el borrador incluye esas tareas en `miseEnPlace`
- **AND** los pasos numerados empiezan después de esa preparación

#### Scenario: Fuente sin preparación previa

- **WHEN** la fuente no describe una preparación previa
- **THEN** `miseEnPlace` queda nulo y no se rellena con los ingredientes ni con los pasos

#### Scenario: Tarea no respaldada por la fuente

- **WHEN** la fuente menciona una preparación ambigua o incompleta
- **THEN** el sistema omite esa tarea en lugar de completarla por su cuenta

### Requirement: Temperaturas de paso con procedencia

Cada paso SHALL admitir hasta tres temperaturas con valor en grados Celsius, contexto —aceite, horno, interior, agua u otro— y procedencia. Una temperatura SHALL marcarse como de la receta solo si la fuente la indica, y como sugerida solo si la técnica la requiere y la fuente no la da; MUST NOT inventarse una temperatura de la receta.

#### Scenario: Temperatura indicada en la fuente

- **WHEN** la fuente dice freír a 180 °C
- **THEN** el paso incluye una temperatura de 180 °C con contexto «aceite» y procedencia «receta»

#### Scenario: Temperatura sugerida

- **WHEN** el paso describe asar y la fuente no da temperatura
- **THEN** el sistema puede añadir una temperatura razonable con procedencia «sugerida»
- **AND** la interfaz la distingue de una temperatura de la fuente

#### Scenario: Paso sin operación térmica

- **WHEN** el paso solo mezcla, emplata o reposa sin calor
- **THEN** no se añade ninguna temperatura

#### Scenario: Valor fuera de rango

- **WHEN** una temperatura no es un número entre 0 y 350 °C
- **THEN** el resultado se rechaza o se omite antes de guardarse

### Requirement: Continuidad del mise en place y las temperaturas en el borrador

La revisión SHALL mostrar el mise en place y las temperaturas extraídas, y el guardado SHALL persistirlas sin alterarlas al cambiar otros campos del borrador.

#### Scenario: Revisión del borrador

- **WHEN** una persona revisa un borrador con mise en place o temperaturas
- **THEN** ambos datos aparecen antes de confirmar
- **AND** se mantienen al ajustar comensales, portada, utensilios u otros campos

#### Scenario: Guardado

- **WHEN** una persona guarda el borrador
- **THEN** el mise en place y las temperaturas se guardan con la receta
- **AND** las temperaturas conservan su contexto y su procedencia

### Requirement: Transcripción completa de vídeos largos

La extracción SHALL usar la transcripción completa del vídeo hasta un máximo procesable y MUST NOT descartar el final de un vídeo largo sin avisar. Cuando la fuente supere ese máximo, SHALL indicarlo y no presentar una receta parcial como completa.

#### Scenario: Vídeo de una hora

- **WHEN** la transcripción de un vídeo supera los 30.000 caracteres
- **THEN** el sistema procesa su contenido completo por partes y conserva las recetas del final del vídeo

#### Scenario: Fuente por encima del máximo

- **WHEN** la transcripción supera el máximo procesable configurado
- **THEN** el sistema informa de que no puede procesar el vídeo entero y no devuelve una receta silenciosamente incompleta

#### Scenario: Progreso por partes

- **WHEN** la extracción trabaja sobre varias partes
- **THEN** la pantalla indica la parte actual y el total, además de la etapa en curso

### Requirement: Unidades de extracción por capítulos o fragmentos

El sistema SHALL dividir una transcripción larga en unidades de extracción, usando los capítulos del vídeo cuando existan y, si no, fragmentos con solape que respeten los límites de frase.

#### Scenario: Vídeo con capítulos

- **WHEN** el vídeo declara capítulos utilizables
- **THEN** cada capítulo se procesa como una unidad y su título sirve de pista para la receta

#### Scenario: Vídeo sin capítulos

- **WHEN** el vídeo no declara capítulos
- **THEN** la transcripción se divide en fragmentos solapados y ninguna frase queda cortada entre dos fragmentos

#### Scenario: Vídeo corto

- **WHEN** la transcripción cabe en una sola unidad
- **THEN** se hace una única extracción, sin llamadas adicionales al proveedor

### Requirement: Fusión de fragmentos de una misma receta

Cuando una misma receta aparezca repartida en varias unidades, el sistema SHALL fusionarla en un solo borrador antes de la revisión, sin duplicar ingredientes ni pasos.

#### Scenario: Receta repartida en dos fragmentos

- **WHEN** una receta empieza en una unidad y continúa en la siguiente
- **THEN** la revisión muestra una sola ficha con todos sus ingredientes y pasos
- **AND** la referencia de paso de cada ingrediente apunta a su posición final

#### Scenario: Misma receta con títulos parecidos

- **WHEN** dos unidades devuelven la misma receta con pequeñas variaciones en el título
- **THEN** se reconocen como la misma receta y no se muestran dos fichas

#### Scenario: Recetas distintas

- **WHEN** dos unidades devuelven recetas diferentes
- **THEN** se conservan por separado, en el orden en que aparecen en la fuente

### Requirement: Varias recetas en una misma fuente

Cada unidad de extracción SHALL poder devolver ninguna, una o varias recetas, y el sistema SHALL validar cada borrador de forma independiente antes de mostrarlo.

#### Scenario: Recopilatorio de tres recetas

- **WHEN** el vídeo describe tres recetas distintas
- **THEN** la revisión presenta tres borradores independientes y permite decidir sobre cada uno

#### Scenario: Una unidad sin receta

- **WHEN** una unidad no describe ninguna receta, por ejemplo una introducción
- **THEN** no produce borrador y no interrumpe el procesamiento del resto

#### Scenario: Un borrador inválido

- **WHEN** uno de los borradores no cumple el esquema obligatorio
- **THEN** se descarta solo ese borrador y los demás siguen disponibles para revisión

### Requirement: Fallo parcial durante el procesamiento por partes

Si una parte de la fuente falla, el sistema SHALL continuar con las demás y SHALL conservar las recetas obtenidas, avisando de que parte del contenido no se pudo procesar.

#### Scenario: Una parte agota el tiempo

- **WHEN** una unidad supera el tiempo de espera y las demás terminan bien
- **THEN** se muestran las recetas obtenidas y un aviso de que parte del vídeo no se procesó

#### Scenario: Todas las partes fallan

- **WHEN** ninguna unidad produce una receta
- **THEN** el sistema muestra el error de extracción correspondiente y no deja borradores a medias

### Requirement: Etiquetas curadas y no seleccionables

La extracción SHALL devolver como máximo cuatro etiquetas de una lista cerrada de etiquetas relevantes y SHALL descartar cualquier otra. La revisión y el detalle SHALL mostrarlas como texto, sin controles para seleccionarlas ni usarlas como filtro.

#### Scenario: Etiquetas relevantes

- **WHEN** una receta cumple alguna de las etiquetas de la lista cerrada, como rápida, económica, vegetariana o sin gluten
- **THEN** el borrador incluye esas etiquetas, hasta un máximo de cuatro

#### Scenario: Etiquetas sin importancia

- **WHEN** el modelo propone etiquetas fuera de la lista, como «cena» o «rico»
- **THEN** se descartan y no aparecen en la revisión ni en la receta guardada

#### Scenario: Límite de etiquetas

- **WHEN** el modelo devuelve más de cuatro etiquetas válidas
- **THEN** se conservan como máximo cuatro y se descartan las sobrantes

#### Scenario: Sin selección

- **WHEN** una persona ve las etiquetas en la revisión o en el detalle
- **THEN** son texto informativo, sin botones, enlaces ni forma de añadirlas o quitarlas

### Requirement: Utensilios necesarios en la extracción

La extracción SHALL incluir la lista de utensilios y herramientas necesarios para cocinar la receta, con nombres de España y sin repeticiones, y la revisión SHALL mostrarlos antes de guardar.

#### Scenario: Utensilios identificados

- **WHEN** la fuente menciona o implica herramientas como una sartén, una batidora o el horno
- **THEN** el borrador incluye esos utensilios con su nombre habitual en España

#### Scenario: Sin utensilios claros

- **WHEN** la fuente no permite identificar ningún utensilio
- **THEN** el borrador no incluye utensilios y la receta se puede guardar igualmente

#### Scenario: Utensilios duplicados

- **WHEN** el modelo devuelve el mismo utensilio con variantes de escritura
- **THEN** se muestra una sola vez

#### Scenario: Revisión

- **WHEN** una persona revisa el borrador
- **THEN** ve la lista de utensilios y puede quitar los que no necesite antes de guardar

### Requirement: Ingredientes en español y coherentes con la receta

La extracción SHALL traducir al español de España los nombres de ingredientes y utensilios aunque la fuente esté en otro idioma, SHALL incluir solo los ingredientes que se usan en la receta y SHALL extraer la cantidad y la unidad siempre que la fuente las indique, incluso si están dichas en voz alta. «Al gusto» SHALL reservarse para sal, pimienta y especias sin cantidad.

#### Scenario: Fuente en otro idioma

- **WHEN** la fuente está en inglés u otro idioma
- **THEN** los ingredientes aparecen con su nombre habitual en España, no en el idioma original

#### Scenario: Cantidad hablada

- **WHEN** la fuente dice «dos cucharadas de aceite» o «500 gramos de harina»
- **THEN** el ingrediente guarda quantity 2 con unit «cucharada» o quantity 500 con unit «g»

#### Scenario: Lista coherente

- **WHEN** se extrae la receta
- **THEN** solo aparecen los ingredientes que se usan en los pasos, con nombres concretos y sin relleno

#### Scenario: Al gusto

- **WHEN** la fuente no da cantidad de sal, pimienta o una especia
- **THEN** se marca «al gusto» sin inventar una cifra

### Requirement: Anotaciones del lexicón en la revisión

La revisión del borrador SHALL anotar los términos del lexicón en los mismos textos que el detalle, sin modificar el borrador ni el texto que se guardará al confirmar.

#### Scenario: Término durante la revisión

- **WHEN** una persona revisa un borrador con un término conocido
- **THEN** el término aparece anotado y muestra su definición
- **AND** el borrador conserva exactamente el texto extraído

#### Scenario: Abrir una definición

- **WHEN** una persona abre y cierra una definición durante la revisión
- **THEN** el borrador no cambia, no se marca como editado y no se pierde el foco del formulario

#### Scenario: Guardado posterior

- **WHEN** una persona guarda el borrador después de consultar una definición
- **THEN** la receta se guarda con el texto original, sin marcas de anotación
