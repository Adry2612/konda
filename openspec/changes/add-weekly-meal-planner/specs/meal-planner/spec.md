# Spec Delta

## Purpose

Permite planificar la semana de comidas con recetas propias y convierte la portada de Konda en un punto de partida diario.

## ADDED Requirements

### Requirement: Plan semanal persistente por persona

El sistema SHALL guardar el plan de comidas de cada persona por fecha y hueco, aislado por cuenta, y SHALL conservarlo entre sesiones y dispositivos.

#### Scenario: Guardar y recuperar el plan

- **WHEN** una persona añade una receta a un día y cierra sesión o cambia de dispositivo
- **THEN** al volver con la misma cuenta el plan muestra la misma entrada en el mismo día

#### Scenario: Plan aislado por cuenta

- **WHEN** una persona abre Inicio con su cuenta
- **THEN** solo ve las entradas de su propio plan y no las de otras cuentas

#### Scenario: Sin sesión

- **WHEN** una persona sin sesión abre Inicio
- **THEN** el sistema la redirige al acceso conservando la ruta solicitada

### Requirement: Huecos de comida por día

Cada día del plan SHALL ofrecer los huecos desayuno, comida, cena y merienda, y SHALL mostrar cada uno aunque esté vacío.

#### Scenario: Día sin planificar

- **WHEN** un día no tiene ninguna receta asignada
- **THEN** sus cuatro huecos aparecen con una acción para añadir receta y sin datos inventados

#### Scenario: Hueco con recetas

- **WHEN** un hueco tiene una o varias recetas asignadas
- **THEN** el hueco muestra sus títulos y el acceso a cada receta

### Requirement: Asignar una receta a un hueco

Desde un hueco, la persona SHALL poder buscar entre sus recetas guardadas y asignar una. La asignación SHALL guardarse sin salir del plan y SHALL reflejarse de inmediato.

#### Scenario: Elegir una receta guardada

- **WHEN** una persona abre el buscador de un hueco y elige una de sus recetas
- **THEN** la receta aparece en ese hueco y el plan la conserva al recargar

#### Scenario: Receta inexistente o ajena

- **WHEN** una persona intenta asignar una receta que no existe o pertenece a otra cuenta
- **THEN** el sistema rechaza la asignación y el hueco queda como estaba

#### Scenario: Fallo al guardar

- **WHEN** el guardado falla por un error del servidor
- **THEN** el plan mantiene el estado anterior y muestra un aviso comprensible para reintentar

### Requirement: Varias recetas por hueco y retirada

Un hueco SHALL admitir más de una receta y SHALL permitir retirar cada una por separado, actualizando el plan de inmediato.

#### Scenario: Añadir una segunda receta

- **WHEN** una persona añade otra receta a un hueco que ya tenía una
- **THEN** el hueco muestra ambas sin sustituir la anterior

#### Scenario: Retirar una receta

- **WHEN** una persona retira una receta de un hueco
- **THEN** esa receta desaparece del hueco y las demás se conservan en su orden

### Requirement: Navegación por semanas

El plan SHALL mostrar una semana completa de lunes a domingo, SHALL permitir avanzar y retroceder y SHALL reflejar la semana seleccionada en la URL para recargarla o compartirla.

#### Scenario: Cambiar de semana

- **WHEN** una persona avanza o retrocede una semana
- **THEN** el plan muestra las fechas y entradas de esa semana y la URL identifica la semana

#### Scenario: Volver a la semana actual

- **WHEN** una persona elige la semana actual estando en otra
- **THEN** el plan vuelve a la semana que contiene hoy y marca el día actual

#### Scenario: Recargar una semana pasada

- **WHEN** una persona recarga la URL de una semana pasada
- **THEN** el plan muestra la misma semana y sus entradas

### Requirement: Inicio prioriza el plan del día

Inicio SHALL mostrar el plan de hoy con sus huecos. Si hoy no tiene entradas, SHALL mostrar en su lugar las últimas recetas añadidas.

#### Scenario: Hoy con comidas planificadas

- **WHEN** una persona abre Inicio y hoy tiene recetas asignadas
- **THEN** ve esas recetas destacadas con su hueco y el enlace a su detalle

#### Scenario: Hoy sin comidas planificadas

- **WHEN** una persona abre Inicio y hoy no tiene nada asignado
- **THEN** ve las últimas recetas añadidas con una invitación a planificar el día

#### Scenario: Sin recetas guardadas

- **WHEN** una persona abre Inicio sin ninguna receta
- **THEN** ve un estado vacío que explica cómo añadir la primera receta y enlaza a la captura

### Requirement: Acceso a la captura desde Inicio

Inicio SHALL mantener un acceso visible a añadir una receta nueva, además del enlace a cada receta del plan.

#### Scenario: Abrir una receta del plan

- **WHEN** una persona selecciona una receta planificada
- **THEN** se abre su detalle

#### Scenario: Añadir una receta nueva

- **WHEN** una persona activa la acción de nueva receta desde Inicio
- **THEN** se abre la comanda de captura
