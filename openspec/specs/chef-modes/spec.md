# chef-modes Specification

## Purpose

Ofrece modos de narración opcionales que reescriben los pasos de una receta con la personalidad de un conjunto de personajes, como un extra curioso que nunca altera los datos ni el funcionamiento principal de Konda.

## Requirements

### Requirement: Activación del modo en Ajustes

La aplicación SHALL ofrecer en Ajustes un interruptor para el modo The Bear, desactivado por defecto, y SHALL conservar la elección entre sesiones en el navegador.

#### Scenario: Primer acceso

- **WHEN** una persona abre Ajustes sin preferencia guardada
- **THEN** el modo The Bear aparece desactivado y la aplicación se comporta como hasta ahora

#### Scenario: Activar el modo

- **WHEN** una persona activa el modo y recarga la aplicación
- **THEN** el modo sigue activo

#### Scenario: Descripción del modo

- **WHEN** se muestra el interruptor
- **THEN** una descripción breve explica que solo cambia el tono de los pasos y no los datos de la receta

### Requirement: Narración por personajes

Con el modo activo, el sistema SHALL generar una versión narrada de los pasos asignando cada uno al personaje que corresponda a su tarea: Sydney para la preparación previa, Carmy para la cocción crítica, Richie para el emplatado y Marcus para repostería y reposos, y SHALL añadir una frase de cierre.

#### Scenario: Receta con varias fases

- **WHEN** se extrae una receta con preparación, cocción y emplatado
- **THEN** la narración asigna los pasos de preparación a Sydney, los de cocción a Carmy y los de emplatado a Richie

#### Scenario: Receta de repostería

- **WHEN** la receta incluye masas, horneados o reposos largos
- **THEN** esos pasos se asignan a Marcus

#### Scenario: Frase de cierre

- **WHEN** se genera la narración de una receta
- **THEN** incluye una frase breve de cierre del servicio

### Requirement: La narración no altera los datos

La narración MUST NOT modificar el título, los ingredientes, las cantidades, los tiempos, los macros ni los pasos originales, y SHALL conservar en cada paso narrado las cantidades, temperaturas y duraciones del paso original.

#### Scenario: Paso con temperatura y tiempo

- **WHEN** un paso original indica «180 °C durante 20 minutos»
- **THEN** su versión narrada conserva esos valores

#### Scenario: Paso que pierde un valor

- **WHEN** una versión narrada omite una cantidad, temperatura o duración del paso original
- **THEN** ese paso se muestra con su texto original y los demás conservan la narración

#### Scenario: Modo desactivado después

- **WHEN** una persona desactiva el modo
- **THEN** la receta se muestra con sus pasos originales sin ningún cambio

### Requirement: Fallo de la narración sin impacto

Si la narración falla o no cumple el formato, el sistema SHALL continuar con la extracción estándar y MUST NOT impedir guardar la receta ni mostrar un error de extracción.

#### Scenario: El modelo no responde

- **WHEN** la generación de la narración agota el tiempo o falla
- **THEN** la receta se presenta con sus pasos originales y se indica que la narración no está disponible

#### Scenario: Formato inválido

- **WHEN** la narración no tiene un paso por cada paso original o usa un personaje desconocido
- **THEN** se descarta la narración completa y la receta se guarda sin ella

#### Scenario: Modo desactivado

- **WHEN** el modo está desactivado durante la extracción
- **THEN** no se hace ninguna llamada adicional al proveedor

### Requirement: Visualización de la narración

Con el modo activo y una receta que tenga narración, el detalle y la revisión SHALL mostrar para cada paso el personaje y la instrucción narrada, la frase de cierre y una etiqueta de dificultad temática, manteniendo accesible el texto original.

#### Scenario: Detalle con narración

- **WHEN** el modo está activo y la receta tiene narración
- **THEN** cada paso muestra el nombre del personaje y su instrucción narrada

#### Scenario: Receta sin narración

- **WHEN** el modo está activo pero la receta se guardó sin narración
- **THEN** se muestran los pasos originales sin personajes

#### Scenario: Acceso al texto original

- **WHEN** se muestra un paso narrado
- **THEN** una persona puede consultar la instrucción original de ese paso

#### Scenario: Accesibilidad

- **WHEN** se muestra el nombre del personaje
- **THEN** se presenta como texto y no solo como color o icono
