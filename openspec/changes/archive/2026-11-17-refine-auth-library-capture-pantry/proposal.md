# Proposal

## Why

Cuatro roces rompen la continuidad del producto: el enlace mágico abre una pestaña nueva aunque Konda ya esté abierta, la biblioteca se filtra con selects poco visuales, la captura mezcla la cola de pendientes con la comanda y la despensa acepta nombres libres que fragmentan la comparación con las recetas.

## What Changes

- **Enlace mágico sin pestaña duplicada**: tras canjear la sesión, la pestaña abierta desde el correo notificará a una pestaña existente de Konda para que tome el foco y navegue al destino. La pestaña nueva intentará cerrarse y, si el navegador no lo permite, continuará en ella. No cambian los tokens, la caducidad ni el callback.
- **Menú visual de filtros**: la biblioteca estrena un panel de filtrado con portadas por categoría de plato y los filtros existentes —tipo de comida, tipo de plato y tiempo máximo—, además de mostrar los filtros activos y conservarlos en la URL.
- **Portadas curadas por categoría**: se añaden imágenes estáticas y consistentes para las categorías del catálogo, con texto alternativo y un estado de reserva si faltan.
- **Captura más compacta**: se reduce la altura del campo de texto y se retira de la comanda el enlace y el contador de recetas pendientes.
- **Pendientes en la biblioteca**: el acceso a la cola, con su contador, pasa a la cabecera de la biblioteca junto a «Nueva receta».
- **Sugerencias en la despensa**: el campo de nombre ofrece un combobox con un catálogo curado de ingredientes y los nombres ya usados en las recetas y en la propia despensa, para reutilizar formas canónicas sin obligar a elegir.
- **Fuera de alcance**: migraciones de base de datos, coincidencia difusa o IA para ingredientes, edición del catálogo por la persona, cambios en la extracción de recetas y rediseño del detalle.

## Capabilities

### New Capabilities

Ninguna.

### Modified Capabilities

- `user-accounts`: el enlace mágico reutiliza una pestaña abierta cuando el navegador lo permite.
- `recipe-library`: la biblioteca incorpora un menú visual de filtros con portadas por categoría.
- `pending-recipes`: el acceso a la cola de pendientes se traslada de la captura a la biblioteca.
- `pantry`: el alta de ingredientes ofrece sugerencias para unificar nombres.

## Impact

- `app/auth/callback/route.ts`, un nuevo coordinador de pestañas en el layout raíz y textos de `messages/*`.
- `app/(app)/page.tsx`, `components/library/*`, `lib/recipes/filters.ts` y `public/filter-covers/*`.
- `components/capture/source-ticket.tsx`, `components/capture/markdown-import.tsx` y `app/(app)/recipes/new/*`.
- `app/(app)/pantry/pantry-manager.tsx`, `lib/pantry/*` y un catálogo de ingredientes en `lib/ingredients/*`.
- Pruebas unitarias de filtros, sugerencias y coordinación de pestañas; pruebas e2e de acceso, biblioteca, captura y despensa.
- Sin cambios de base de datos, sin dependencias nuevas y sin cambios en la API de extracción.
