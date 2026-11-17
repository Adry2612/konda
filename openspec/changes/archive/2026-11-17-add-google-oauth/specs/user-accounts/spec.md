# Spec Delta

## MODIFIED Requirements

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

## ADDED Requirements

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
