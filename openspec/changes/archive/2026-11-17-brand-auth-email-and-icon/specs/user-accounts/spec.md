# Spec Delta

## ADDED Requirements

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
