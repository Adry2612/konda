# Spec Delta

## ADDED Requirements

### Requirement: Controles de selección sin solapamiento

Los controles de selección de la interfaz SHALL reservar espacio a la derecha para su indicador y MUST NOT permitir que el texto de la opción elegida se solape con él. El indicador SHALL ser visible, pertenecer a la iconografía del sistema y mantener el foco de teclado visible.

#### Scenario: Selector con texto largo

- **WHEN** una opción seleccionada ocupa todo el ancho disponible de un control de selección
- **THEN** el texto se recorta antes de invadir el espacio del indicador
- **AND** el indicador sigue completo y legible

#### Scenario: Pantalla pequeña

- **WHEN** la interfaz se muestra a 375 px de ancho
- **THEN** los selectores de la biblioteca y del bloque de maridaje no se solapan ni desbordan horizontalmente

#### Scenario: Pantalla grande

- **WHEN** la interfaz se muestra a 1280 px de ancho
- **THEN** los selectores mantienen la misma separación entre texto e indicador

#### Scenario: Foco por teclado

- **WHEN** una persona recorre un selector con Tab
- **THEN** el foco es visible en todo el control, incluido el indicador
- **AND** el selector sigue funcionando con las teclas del sistema
