# Spec Delta

## Purpose

Convierte la receta guardada en una guía ejecutable a pantalla completa mientras se cocina, con el paso actual siempre visible, temporizadores fiables y la preparación previa bajo control.

## ADDED Requirements

### Requirement: Inicio del Service Mode

El sistema SHALL ofrecer desde el detalle de la receta un inicio del Service Mode que ocupe toda la ventana y oculte la navegación habitual.

#### Scenario: Inicio desde el detalle

- **WHEN** una persona elige iniciar el Service Mode de una receta propia
- **THEN** se muestra la vista de cocina a pantalla completa con el primer paso o la checklist inicial

#### Scenario: Receta sin pasos

- **WHEN** la receta no tiene pasos registrados
- **THEN** el sistema no inicia el Service Mode y explica que la receta está incompleta

### Requirement: Navegación paso a paso

El sistema SHALL mostrar un paso cada vez, indicar la posición dentro del total y permitir avanzar, retroceder y volver al inicio sin perder el estado de los pasos completados.

#### Scenario: Avance entre pasos

- **WHEN** una persona pulsa avanzar en un paso que no es el último
- **THEN** ve el siguiente paso y el indicador de posición se actualiza

#### Scenario: Retroceso entre pasos

- **WHEN** una persona pulsa retroceder en un paso que no es el primero
- **THEN** vuelve al paso anterior con su temporizador y su estado conservados

#### Scenario: Último paso

- **WHEN** una persona avanza desde el último paso
- **THEN** el sistema muestra un cierre de sesión con la opción de volver a la receta o repetirla

### Requirement: Temporizador por paso

El sistema SHALL permitir iniciar, pausar y reiniciar un temporizador asociado al paso actual, y SHALL avisar de forma perceptible al llegar a cero.

#### Scenario: Cuenta atrás completada

- **WHEN** el temporizador llega a cero
- **THEN** el sistema emite un aviso visual y sonoro y mantiene el paso visible

#### Scenario: Navegación con temporizador activo

- **WHEN** una persona cambia de paso mientras un temporizador está en marcha
- **THEN** el temporizador sigue corriendo y, al volver al paso, muestra el tiempo restante real

#### Scenario: Pestaña en segundo plano

- **WHEN** la persona cambia de pestaña o bloquea el dispositivo y luego vuelve
- **THEN** el tiempo mostrado se recalcula desde la hora de inicio y no continúa desde el último valor pintado

#### Scenario: Reinicio del temporizador

- **WHEN** una persona reinicia el temporizador del paso actual
- **THEN** la cuenta vuelve a la duración original y se detiene

### Requirement: Checklist de mise en place

El sistema SHALL mostrar la lista de ingredientes de la receta como checklist previa, permitir marcar y desmarcar cada elemento y reflejar el progreso de preparación.

#### Scenario: Marcado de un ingrediente

- **WHEN** una persona marca un ingrediente de la checklist
- **THEN** el elemento queda visualmente completado y el progreso aumenta

#### Scenario: Desmarcado de un ingrediente

- **WHEN** una persona desmarca un ingrediente previamente completado
- **THEN** el progreso se reduce en consecuencia

### Requirement: Continuidad de la sesión

El sistema SHALL conservar el paso actual, los temporizadores y la checklist de la sesión en curso, de modo que una recarga accidental no obligue a empezar de nuevo.

#### Scenario: Recarga durante la cocción

- **WHEN** una persona recarga la página del Service Mode de la misma receta
- **THEN** vuelve al paso en el que estaba, con los tiempos recalculados y la checklist conservada

#### Scenario: Sesión de otra receta

- **WHEN** una persona inicia el Service Mode de una receta distinta a la sesión guardada
- **THEN** el sistema empieza una sesión nueva y no mezcla el estado de la anterior

### Requirement: Salida controlada del Service Mode

El sistema SHALL pedir confirmación antes de abandonar una sesión en curso y SHALL recordar la opción de descartarla o conservarla para retomarla después.

#### Scenario: Intento de salida

- **WHEN** una persona pulsa salir o usa el gesto de volver durante una sesión activa
- **THEN** el sistema pregunta si desea conservar la sesión o descartarla

#### Scenario: Sesión descartada

- **WHEN** una persona confirma descartar la sesión
- **THEN** el sistema borra su estado guardado y vuelve a la receta
