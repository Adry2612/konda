# Spec Delta

## ADDED Requirements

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
