# Proposal

## Why

La pantalla donde se pega una URL o un texto es la primera interacción real con Konda, y hoy no comparte el lenguaje editorial del resto: el formulario se apoya en una tarjeta genérica y el progreso usa una escena de tabla inclinada que no se lee como una tabla de cortar vista de frente. La espera de una extracción puede durar minutos; ese momento debería sentirse como parte del producto, no como un formulario de trámite.

Este cambio rediseña solo la entrada y el progreso. La revisión del borrador, el vídeo, la portada y la extracción ya están resueltos por cambios anteriores y no se tocan.

## What Changes

- **Composición editorial de la captura**: sustituir la tarjeta genérica por una composición tipo comanda de cocina, con titular editorial, etiquetas monoespaciadas, reglas de 1 px y jerarquía tipográfica del tema. Mismos tokens, sin colores nuevos.
- **Selector de origen**: los modos «Desde un vídeo» y «Desde texto» pasan a un control de dos posiciones integrado en la comanda, conservando el texto introducido al alternar.
- **Escena de progreso frontal**: nueva ilustración de una tabla de cortar vista de frente, con un cuchillo de chef cortando un ingrediente. El ingrediente cambia por etapa (tomate, cebolla, zanahoria), el cuchillo tiene un ciclo de corte y las piezas se separan.
- **Progreso legible**: la escena acompaña, no sustituye, a la etapa en curso, la barra de progreso y el texto `aria-live`; con movimiento reducido se muestra una pose estática.
- **Estados integrados**: sin clave, duplicado, error y reintento se presentan dentro de la misma comanda, con la misma jerarquía y sin saltos de layout.
- **Responsive y accesibilidad**: composición de una columna a 375 px, foco visible, etiquetas asociadas y escena decorativa (`aria-hidden`).
- **Fuera de alcance**: rediseñar la revisión, cambiar la lógica de extracción, añadir etapas nuevas, tocar el reproductor o las portadas, y modificar el tema global.

## Capabilities

### New Capabilities

- `capture-experience`: composición, modos de origen, estados y representación visual del progreso de la captura.

### Modified Capabilities

Ninguna: la lógica de ingesta no cambia; la capacidad nueva describe la presentación y sus estados.

## Impact

- `app/(app)/recipes/new/capture-flow.tsx` (estado inicial, comanda y estados).
- `components/capture/scenes.tsx` (nueva escena frontal) y `components/capture/extraction-progress.tsx`.
- `messages/es.json` y `messages/en.json`; posibles clases en `app/globals.css` solo si hacen falta patrones de comanda, sin tokens nuevos.
- Pruebas de componente de la comanda y de la escena, más una comprobación e2e de la captura y del movimiento reducido.
- Dependencia de secuencia: `add-social-video-ingestion` está en curso y modifica el mismo `capture-flow.tsx`; este cambio debe implementarse después de cerrarlo para evitar conflictos.
- Sin migraciones, sin dependencias nuevas y sin cambios en la API de extracción.
