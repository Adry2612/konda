# Spec Delta

## ADDED Requirements

### Requirement: Acceso al glosario en la navegación

El armazón autenticado SHALL incluir un acceso al glosario junto a Biblioteca, Recetario, Despensa y Ajustes, con el nombre traducido, estado activo y funcionamiento por teclado.

#### Scenario: Sección activa

- **WHEN** una persona está en `/glossary`
- **THEN** el acceso al glosario aparece como activo y los demás como inactivos

#### Scenario: Navegación por teclado

- **WHEN** una persona recorre la navegación con Tab
- **THEN** el acceso al glosario recibe el foco visible y se activa con Intro

#### Scenario: Pantalla pequeña

- **WHEN** la ventana mide 375 px
- **THEN** el acceso sigue disponible sin desbordar la cabecera
- **AND** conserva un nombre accesible aunque la etiqueta visible esté oculta
