# user-accounts Specification

## Purpose
Permite que cada persona acceda a Konda con su propia cuenta y mantenga sus recetas, su despensa y sus preferencias aisladas de las del resto de usuarios.

## Requirements

### Requirement: Acceso sin contraseña mediante enlace mágico

El sistema SHALL ofrecer el acceso por enlace mágico solo cuando la función esté habilitada. Por defecto MUST NOT mostrar el formulario de correo ni enviar enlaces; el código y la plantilla se conservan para reactivarla.

#### Scenario: Envío correcto del enlace

- **WHEN** una persona introduce un correo con formato válido y solicita el acceso con la función habilitada
- **THEN** el sistema envía un enlace de acceso a ese correo y muestra una confirmación que no revela si el correo estaba registrado
- **AND** el enlace deja de ser válido después de usarse una vez o al expirar

#### Scenario: Correo con formato inválido

- **WHEN** una persona introduce un texto que no es un correo válido
- **THEN** el sistema rechaza la solicitud, mantiene el foco en el campo y muestra un mensaje de error comprensible

#### Scenario: Enlace caducado o ya utilizado

- **WHEN** una persona abre un enlace de acceso caducado o ya consumido
- **THEN** el sistema muestra un error accionable con la opción de solicitar un enlace nuevo
- **AND** no crea una sesión

#### Scenario: Acceso por correo desactivado

- **WHEN** la función de enlace mágico está desactivada, que es el valor por defecto
- **THEN** la pantalla de acceso no muestra el campo de correo
- **AND** no se envía ningún correo
- **AND** Google e invitado siguen disponibles

#### Scenario: Reactivación del acceso por correo

- **WHEN** la función de enlace mágico se habilita
- **THEN** el formulario de correo vuelve a mostrarse junto a Google e invitado

### Requirement: Apertura del enlace mágico en la pestaña existente

Al completar un enlace mágico, el sistema SHALL reutilizar una pestaña de Konda ya abierta cuando el navegador lo permita: la pestaña nueva SHALL notificar a la existente para que tome el foco y navegue al destino, e intentará cerrarse. Si el navegador bloquea el cierre, la pestaña nueva SHALL continuar en el destino sin mostrar un error. MUST NOT debilitar el enlace de un solo uso, su caducidad ni el intercambio de sesión.

#### Scenario: Pestaña existente abierta

- **WHEN** una persona abre el enlace mágico mientras Konda ya está abierta en otra pestaña
- **THEN** la pestaña existente pasa a primer plano y muestra el destino solicitado
- **AND** la pestaña nueva se cierra si el navegador lo permite

#### Scenario: El navegador bloquea el cierre

- **WHEN** la pestaña abierta desde el correo no puede cerrarse por sí misma
- **THEN** continúa en el destino solicitado
- **AND** no muestra un error ni pierde la sesión recién creada

#### Scenario: Sin pestaña existente

- **WHEN** una persona abre el enlace mágico sin otra pestaña de Konda abierta
- **THEN** la pestaña nueva completa el acceso y navega al destino con normalidad

#### Scenario: Enlace inválido

- **WHEN** el enlace está caducado o ya se ha usado
- **THEN** se mantiene el error accionable actual
- **AND** no se notifica a ninguna pestaña ni se crea una sesión

### Requirement: Acceso con Google

El sistema SHALL permitir iniciar sesión con una cuenta de Google mediante OAuth, sin solicitar contraseña ni enviar correos, y SHALL devolver a la persona a la ruta solicitada.

#### Scenario: Inicio con Google

- **WHEN** una persona elige continuar con Google y autoriza el acceso
- **THEN** el sistema crea o recupera su cuenta y la deja autenticada
- **AND** no se envía ningún correo

#### Scenario: Retorno a la ruta solicitada

- **WHEN** la persona intentaba abrir una ruta privada antes de entrar
- **THEN** tras autorizar Google vuelve a esa ruta

#### Scenario: Cuenta existente con el mismo correo

- **WHEN** la persona ya tenía una cuenta de Konda con el mismo correo verificado
- **THEN** Google se vincula a esa cuenta y conserva sus recetas y su despensa

#### Scenario: Error de Google

- **WHEN** la autorización falla o se cancela
- **THEN** el sistema vuelve al acceso con un mensaje comprensible
- **AND** ofrece reintentar con Google o entrar como invitado

#### Scenario: Opciones disponibles

- **WHEN** se muestra la pantalla de acceso con el enlace mágico desactivado
- **THEN** aparecen «Continuar con Google» y «Probar sin cuenta»
- **AND** no aparece un campo de correo

### Requirement: Sesión persistente y cierre de sesión explícito

El sistema SHALL mantener la sesión iniciada entre recargas y visitas posteriores hasta que la persona cierre sesión o el token expire, y SHALL permitir cerrar sesión desde cualquier vista autenticada.

#### Scenario: Sesión que sobrevive a una recarga

- **WHEN** una persona autenticada recarga la aplicación o vuelve más tarde con el token vigente
- **THEN** accede directamente a su contenido sin volver a autenticarse

#### Scenario: Cierre de sesión

- **WHEN** una persona autenticada elige cerrar sesión
- **THEN** el sistema invalida la sesión local y la redirige a la pantalla de acceso
- **AND** el contenido privado deja de estar visible

### Requirement: Protección de rutas privadas

Toda vista con datos de usuario SHALL requerir una sesión válida y redirigir a la pantalla de acceso cuando no la haya, conservando la ruta solicitada para retomarla tras autenticarse.

#### Scenario: Acceso anónimo a una vista privada

- **WHEN** una persona sin sesión abre una URL de biblioteca, despensa o Service Mode
- **THEN** el sistema la redirige a la pantalla de acceso
- **AND** tras autenticarse la devuelve a la URL solicitada originalmente

#### Scenario: Sesión expirada durante el uso

- **WHEN** la sesión expira mientras la persona usa una vista privada
- **THEN** el sistema deja de mostrar datos privados y ofrece volver a autenticarse sin perder el contexto de navegación

### Requirement: Aislamiento de datos por usuario

El sistema SHALL garantizar que ninguna persona pueda leer, modificar ni eliminar recetas, ingredientes de despensa o preferencias de otra, incluso mediante peticiones directas al backend.

#### Scenario: Consulta de datos ajenos

- **WHEN** una persona autenticada intenta acceder por identificador a una receta que pertenece a otra cuenta
- **THEN** el sistema responde como si el recurso no existiera y no revela ningún dato de la receta

#### Scenario: Escritura con identidad ajena

- **WHEN** una petición intenta crear o modificar un registro asignándolo a otro usuario
- **THEN** el sistema rechaza la operación y no persiste ningún cambio

### Requirement: Recuperación ante errores de autenticación

El sistema SHALL mostrar mensajes accionables y en el idioma activo cuando el proveedor de identidad devuelva un error, sin exponer detalles internos ni tokens.

#### Scenario: Proveedor de identidad no disponible

- **WHEN** el servicio de autenticación responde con un error o no responde dentro del tiempo esperado
- **THEN** el sistema informa de que no se pudo completar el acceso y permite reintentar
- **AND** no muestra trazas, códigos internos ni el contenido del token

### Requirement: Acceso como invitado sin correo

El sistema SHALL permitir iniciar una sesión anónima desde la pantalla de acceso, sin correo ni contraseña, con datos aislados por cuenta. La pantalla SHALL advertir de que esa sesión depende de este navegador y no se puede recuperar tras cerrar sesión.

#### Scenario: Entrada como invitado

- **WHEN** una persona elige continuar sin cuenta
- **THEN** se crea una sesión anónima y accede a la biblioteca
- **AND** no se envía ningún correo

#### Scenario: Persistencia de los datos de invitado

- **WHEN** la persona vuelve con la cookie de sesión vigente
- **THEN** conserva sus recetas y su despensa

#### Scenario: Aviso de no recuperación

- **WHEN** se muestra la opción de invitado
- **THEN** se advierte de que los datos quedan ligados a este navegador y de que no se pueden recuperar tras cerrar sesión

### Requirement: Correo de acceso con identidad de marca

El correo del enlace mágico SHALL usar la identidad visual de Konda —fondo carbón, texto blanco roto y sello rojo—, estar redactado en español y presentar un enlace de acceso claramente reconocible. MUST NOT incluir contraseñas, tokens en claro ni datos internos.

#### Scenario: Envío con identidad de Konda

- **WHEN** una persona solicita un enlace de acceso
- **THEN** el correo muestra el sello rojo y el nombre Konda
- **AND** el cuerpo incluye un enlace de un solo uso con una llamada a la acción comprensible
- **AND** el correo está redactado en español

#### Scenario: Enlace de acceso disponible

- **WHEN** la persona abre el correo
- **THEN** puede activar el enlace de acceso desde el botón o desde la URL en texto
- **AND** el enlace conserva el destino de retorno solicitado por la aplicación

### Requirement: Legibilidad del correo sin imágenes

Cuando el cliente de correo bloquee las imágenes remotas o no admita SVG, el mensaje SHALL seguir siendo comprensible: el sello SHALL representarse sin depender de imágenes remotas ni de SVG y SHALL tener un nombre accesible. El enlace de acceso SHALL permanecer disponible. El contraste del texto y del botón SHALL cumplir AA.

#### Scenario: Imágenes bloqueadas

- **WHEN** el cliente no carga imágenes remotas
- **THEN** el sello sigue visible y su nombre accesible identifica a Konda
- **AND** el asunto, el mensaje y el enlace siguen siendo legibles sin la imagen

#### Scenario: Contraste suficiente

- **WHEN** se revisa el correo en un cliente compatible
- **THEN** el texto y el botón cumplen el nivel AA de WCAG
