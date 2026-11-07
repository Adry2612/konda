# ai-credentials Specification

## Purpose
Permite que cada persona use su propia clave de un proveedor de IA para extraer y razonar sobre recetas, sin que Konda almacene esa clave en sus servidores y pudiendo añadir proveedores en el futuro.

## Requirements

### Requirement: Configuración de la clave por parte del usuario

El sistema SHALL ofrecer una pantalla de ajustes donde la persona introduce su propia clave de API, y SHALL indicar con claridad qué proveedor está activo y si la configuración está completa.

#### Scenario: Primera configuración

- **WHEN** una persona sin clave abre los ajustes de IA
- **THEN** el sistema explica que la clave es personal, dónde obtenerla y qué funciones la requieren
- **AND** muestra el campo de clave vacío sin ningún valor precargado

#### Scenario: Configuración ya existente

- **WHEN** una persona con clave guardada abre los ajustes de IA
- **THEN** el sistema indica que hay una clave configurada y muestra solo sus últimos caracteres
- **AND** ofrece las acciones de reemplazar y eliminar

### Requirement: Almacenamiento exclusivamente en el navegador

La clave SHALL guardarse únicamente en el almacenamiento local del navegador de la persona y MUST NOT persistirse en la base de datos, en cookies de servidor, en logs ni en servicios de analítica.

#### Scenario: Petición atendida por el servidor

- **WHEN** el servidor recibe una petición que incluye la clave en la cabecera
- **THEN** la usa para esa petición y la descarta al terminar
- **AND** ningún registro del servidor contiene la clave completa

#### Scenario: Inspección del almacenamiento persistente

- **WHEN** se revisan la base de datos y las cookies de la aplicación
- **THEN** no existe ningún registro de la clave de IA de la persona

### Requirement: Validación de la clave antes de su uso

El sistema SHALL verificar la clave contra el proveedor antes de darla por válida y SHALL distinguir entre clave inválida, cuota agotada, proveedor no disponible y fallo de red.

#### Scenario: Clave válida

- **WHEN** una persona guarda una clave que el proveedor acepta
- **THEN** el sistema confirma la validación y habilita las funciones que dependen de la IA

#### Scenario: Clave rechazada

- **WHEN** una persona guarda una clave que el proveedor rechaza por inválida o revocada
- **THEN** el sistema no la guarda como válida y muestra cómo obtener una nueva

#### Scenario: Cuota agotada

- **WHEN** el proveedor responde que se agotó la cuota de la clave
- **THEN** el sistema lo comunica de forma diferenciada de una clave inválida e indica cuándo reintentar

### Requirement: Eliminación de la clave

El sistema SHALL permitir eliminar la clave guardada, y tras hacerlo MUST dejar la aplicación en estado no configurado sin conservar copia alguna.

#### Scenario: Eliminación voluntaria

- **WHEN** una persona elimina su clave desde los ajustes
- **THEN** el sistema borra el valor del almacenamiento local y confirma la acción
- **AND** las funciones que requieren IA quedan deshabilitadas con un aviso que lleva a configurarla

#### Scenario: Uso de una función dependiente sin clave

- **WHEN** una persona sin clave intenta extraer una receta
- **THEN** el sistema no envía ninguna petición al proveedor y la dirige a la configuración de la clave

### Requirement: Contrato de proveedor extensible

El sistema SHALL procesar las solicitudes de IA mediante un contrato de proveedor identificado por un nombre, y SHALL rechazar con un error explícito cualquier proveedor no implementado en lugar de intentar una llamada genérica.

#### Scenario: Proveedor soportado

- **WHEN** la aplicación solicita una operación de IA para el proveedor implementado
- **THEN** el servidor la ejecuta con ese proveedor y devuelve el resultado validado

#### Scenario: Proveedor desconocido

- **WHEN** una petición declara un proveedor que el sistema no implementa
- **THEN** el servidor responde con un error de solicitud inválida que nombra el proveedor
- **AND** no contacta con ningún servicio externo
