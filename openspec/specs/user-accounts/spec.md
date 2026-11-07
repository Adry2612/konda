# user-accounts Specification

## Purpose
Permite que cada persona acceda a Konda con su propia cuenta y mantenga sus recetas, su despensa y sus preferencias aisladas de las del resto de usuarios.

## Requirements

### Requirement: Acceso sin contraseña mediante enlace mágico

El sistema SHALL autenticar a las personas enviando un enlace de un solo uso al correo indicado, sin solicitar ni almacenar contraseñas.

#### Scenario: Envío correcto del enlace

- **WHEN** una persona introduce un correo con formato válido y solicita el acceso
- **THEN** el sistema envía un enlace de acceso a ese correo y muestra una confirmación que no revela si el correo estaba registrado
- **AND** el enlace deja de ser válido después de usarse una vez o al expirar

#### Scenario: Correo con formato inválido

- **WHEN** una persona introduce un texto que no es un correo válido
- **THEN** el sistema rechaza la solicitud, mantiene el foco en el campo y muestra un mensaje de error comprensible

#### Scenario: Enlace caducado o ya utilizado

- **WHEN** una persona abre un enlace de acceso caducado o ya consumido
- **THEN** el sistema muestra un error accionable con la opción de solicitar un enlace nuevo
- **AND** no crea una sesión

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
