# Design

## Context

Ver `proposal.md` — Why.

Hoy `app/(app)/page.tsx` agrupa las recetas por categoría cuando no hay búsqueda ni filtro de categoría, usando `groupRecipesByCategory`. La biblioteca ya tiene búsqueda, filtros (comida, estilo, categoría, tiempo) y tarjetas con miniatura. La navegación principal es una lista de tres elementos en `components/app-shell/main-nav.tsx`, y la ruta de detalle cuelga de `/recipes/[id]`.

## Goals / Non-Goals

**Goals:**

- Separar el feed cronológico (inicio) de la exploración por tipo de plato (recetario).
- Reutilizar tarjetas, consultas y agrupación existentes sin duplicar lógica.
- Mantener accesibles los filtros actuales desde inicio.

**Non-Goals:**

- Cambiar el esquema de datos, la categorización o la revisión.
- Añadir ordenación o paginación nuevas al recetario.
- Editar recetas o reasignar categorías desde el recetario.

## Decisions

### 1. Inicio plano, recetario en ruta propia

`app/(app)/page.tsx` deja de calcular grupos y siempre renderiza la cuadrícula plana. La agrupación se mueve a `app/(app)/recetario/page.tsx`, que llama a `listRecipes` con los filtros vacíos y reutiliza `groupRecipesByCategory`.

Alternativa descartada: dos secciones en la misma página. Alarga el inicio y vuelve a mezclar feed y exploración, que es justo lo que se quiere separar.

### 2. El recetario ignora búsqueda y filtros

El recetario muestra la colección completa agrupada. La búsqueda y los filtros siguen viviendo en inicio, donde ya existen. Así el recetario es predecible y no duplica el formulario de filtros.

Alternativa descartada: reutilizar `LibraryFiltersForm` en el recetario. Duplicaría estado en la URL y haría ambiguo qué vista filtra.

### 3. Índice de anclas, no filtro

El índice superior enlaza a `#category-<slug>` con `scroll-margin-top` para compensar el encabezado fijo. Se generan solo las categorías presentes. Es nativo, accesible y no añade estado de cliente.

Alternativa descartada: índice con seguimiento de sección activa mediante `IntersectionObserver`. Aporta poco para 14 categorías y añade un componente cliente.

### 4. Navegación con cuatro elementos

`main-nav.tsx` añade `{ href: "/recetario", labelKey: "recipeBook", icon: BookOpen }`. Para que el detalle de una receta no marque Recetario como activo, `match` se limita a `["/recetario"]` en lugar de incluir `/recipes`. El elemento de Biblioteca mantiene `match: ["/", "/recipes"]`.

En móvil se mantienen iconos con etiqueta oculta para lectores de pantalla, como el resto de elementos.

### 5. Textos y accesibilidad

Se añaden las claves `nav.recipeBook`, `recipeBook.*` en `messages/es.json` y `messages/en.json`. Cada sección usa `section` con `aria-labelledby`, el contador es texto fuera del encabezado y el estado vacío reutiliza el patrón de la biblioteca.

## Risks / Trade-offs

- **Duplicación de la tarjeta y el encabezado de sección** → extraer un `CategorySection` compartido solo si el recetario necesita variantes; si no, reutilizar `RecipeCard` tal cual.
- **El índice puede quedar obsoleto si las categorías cambian** → se deriva siempre de `groupRecipesByCategory`, no de una lista escrita a mano.
- **Usuarios que esperaban el agrupado en inicio** → el recetario queda a un clic y la navegación lo hace descubrible; el filtro por categoría sigue en inicio.
- **Anclas tapadas por el header fijo** → `scroll-mt-24` en cada sección.

## Migration Plan

Sin migración de datos. Solo código y textos. Rollback: restaurar la agrupación en `app/(app)/page.tsx` y retirar la ruta y la entrada de navegación.
