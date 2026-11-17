# Design

## Context

Ver `proposal.md` — Why. El punto de partida:

- El callback actual (`app/auth/callback/route.ts`) canjea el código y redirige a `next`. Los enlaces del correo los abre el cliente de correo en una pestaña nueva y el navegador no permite cerrar pestañas que no abrió un script.
- La biblioteca filtra con selects (`components/library/library-filters.tsx`) y parámetros `q`, `meal`, `dish`, `category` y `max`. Hay 14 categorías en `lib/recipes/categories.ts` y ninguna imagen de categoría en `public/`.
- La captura usa un `textarea` con `min-h-56` y el enlace a pendientes vive dentro de `MarkdownImport`, que se reutiliza en el modo texto y en el estado sin clave.
- La despensa guarda `name` y `normalized_name` con `normalizeIngredientName`; no hay catálogo de ingredientes ni consulta de sugerencias.
- El cambio `brand-auth-email-and-icon` está completo y sin commitear; toca el logo del login y el correo. Esta rama lo arrastra y no lo modifica.

## Goals / Non-Goals

**Goals:**

- Reutilizar una pestaña existente al completar el enlace mágico con una degradación limpia.
- Convertir los filtros de la biblioteca en un menú visual con portadas estáticas por categoría.
- Descongestionar la captura y mover el acceso a pendientes a la biblioteca.
- Unificar nombres de ingredientes con sugerencias sin bloquear el texto libre.
- Mantener los tokens, la i18n, la accesibilidad y el comportamiento responsive actuales.

**Non-Goals:**

- Migraciones, nuevas tablas o columnas.
- Coincidencia difusa, IA o traducción automática de ingredientes.
- Garantizar el cierre de la pestaña nueva en todos los navegadores.
- Rediseñar el detalle de receta, la extracción o el guardado.

## Decisions

### 1. Coordinación de pestañas con BroadcastChannel y respaldo en localStorage

Tras canjear el código, el callback redirige a una página de retorno ligera (`/auth/return?next=…`). Esa página:

1. Publica un mensaje `konda-auth-return` con el destino en `BroadcastChannel`.
2. Espera un acuse `konda-auth-ack` durante un margen corto.
3. Si hay acuse, intenta `window.close()`; si el navegador lo bloquea, navega al destino.
4. Si no hay acuse, navega al destino sin esperar más.

Un componente cliente en el layout raíz escucha el canal y el evento `storage` como respaldo. Al recibir el mensaje, navega al destino y llama a `window.focus()`. Los mensajes solo llevan la ruta de destino, nunca tokens ni datos de sesión; las cookies ya están establecidas por el callback.

**Alternativas descartadas:** `window.opener` (el enlace del correo no tiene opener); `launch_handler` de la PWA (solo aplica a la app instalada); redirección directa (no puede enfocar otra pestaña).

### 2. Menú de filtros como diálogo modal con estado en la URL

Se usa un `<dialog>` nativo abierto con `showModal()`: aporta foco atrapado, Escape y backdrop sin dependencias. El disparador es un botón «Filtrar» en la cabecera de la biblioteca. El diálogo contiene:

- Rejilla de portadas por categoría, con «Todas» como primera opción.
- Selector de tiempo de comida con los valores actuales (`breakfast`, `lunch`, `dinner`, `snack`; etiquetas actuales Desayuno, Almuerzo, Cena y Tentempié).
- Tipo de plato y tiempo máximo.
- Campo de búsqueda y chips de filtros activos con limpieza individual y total.
- Acciones «Aplicar» y «Limpiar».

El estado se serializa con `filtersToParams` y se aplica con navegación de App Router, igual que hoy. El componente deriva todo de `initial`, de modo que recargar o compartir la URL conserva el menú. Las portadas viven en `public/filter-covers/<category>.webp`; si faltan, la tarjeta muestra el nombre sobre `bg-raised` con borde y un icono decorativo. El texto alternativo sale de `library.category.*`.

**Alternativas descartadas:** panel inline permanente (ocupa demasiado en móvil); acordeón (peor foco y peor jerarquía visual); selects actuales (no permiten portadas).

### 3. Portadas estáticas curadas

Se añaden 14 imágenes WebP con una dirección visual común —fotografía editorial oscura, sin texto— y proporción 4:3, optimizadas para menos de ~80 KB cada una. Next.js las sirve con `next/image` o `<img>` con `loading="lazy"` y dimensiones explícitas. La categoría «other» usa una composición neutra. Los activos se versionan en el repositorio para que el build no dependa de red.

**Alternativas descartadas:** portadas dinámicas de la primera receta (vacías al principio y cambian sin control); iconos Phosphor (la petición pide portadas).

### 4. Captura compacta y pendientes en la biblioteca

- El `textarea` pasa de `min-h-56` a `min-h-40` (160 px) manteniendo el ancho, el padding y el foco actuales.
- `MarkdownImport` deja de recibir `pendingCount` y de pintar el enlace; `SourceTicket` y `CaptureFlow` dejan de propagarlo. La página de nueva receta deja de consultar el contador.
- `app/(app)/page.tsx` consulta `countPendingRecipes()` y pinta un enlace con contador junto a «Nueva receta». El enlace usa el mismo patrón visual que la acción secundaria de la cabecera.
- El contador se recalcula en cada carga de la biblioteca; las acciones de importar, guardar y descartar ya revalidan sus rutas y la navegación a la biblioteca trae el valor fresco.

**Alternativas descartadas:** mover el acceso a la navegación principal (más peso permanente); dejarlo solo en el recetario (queda lejos del flujo de captura).

### 5. Sugerencias de despensa con catálogo curado e historial

- `lib/ingredients/catalog.ts` declara una lista pequeña y revisable de ingredientes comunes con forma ES/EN y alias; se normaliza con `normalizeIngredientName` para comparar.
- Una consulta de servidor obtiene los nombres distintos de `recipe_ingredients` y `pantry_items` del usuario. RLS ya limita ambas tablas; se deduplica por `normalized_name` y se limita el número de sugerencias enviadas al cliente.
- El cliente combina catálogo e historial, prioriza el historial para mostrar la forma que la persona ya usa y filtra por prefijo y subcadena normalizados. El desplegable muestra como máximo 8 opciones.
- El control sigue el patrón combobox de ARIA 1.2: `role="combobox"`, `aria-expanded`, `aria-controls`, `aria-activedescendant`, listbox de opciones, flechas, Intro, Escape y cierre al salir del campo. Elegir una opción rellena el nombre; no elegir nada mantiene el texto libre y el alta sigue pasando por `addPantryItem` y su normalización.
- No se añade tabla ni migración: el catálogo es código y el historial se lee de datos existentes.

**Alternativas descartadas:** solo catálogo (no cubre ingredientes propios); solo historial (una despensa nueva no tendría sugerencias); IA (coste y no determinismo).

## Risks / Trade-offs

- **El navegador bloquea el cierre o el foco de la pestaña nueva** → la página de retorno navega al destino; el comportamiento sigue siendo correcto aunque quede una pestaña de más.
- **BroadcastChannel no está disponible** → se escucha también el evento `storage`; si ninguno funciona, la pestaña nueva continúa.
- **Doble navegación entre pestañas** → el destino es idempotente y la pestaña existente navega una sola vez por identificador de mensaje.
- **Las 14 portadas añaden peso al repositorio** → WebP optimizado, dimensiones explícitas y carga diferida.
- **El catálogo curado se queda corto** → el historial del usuario cubre los nombres propios y el catálogo se amplía en un cambio posterior.
- **La consulta de historial crece con las recetas** → se deduplica y se limita en servidor; el payload solo lleva nombres.
- **El cambio de marca pendiente comparte la rama** → se revisa y se commitea por separado antes de mezclar; no se toca su lógica.

## Migration Plan

Sin migraciones de datos. Los activos y componentes se despliegan con el código; las recetas y la despensa no cambian de forma. Reversión: restaurar el callback directo, retirar `/auth/return` y el coordinador, y volver a los filtros y a la captura anteriores; no hay estado persistido que deshacer.

## Open Questions

Ninguna. La dirección visual concreta de las portadas se decide al generarlas, sin cambiar el contrato de la spec ni el enfoque.
