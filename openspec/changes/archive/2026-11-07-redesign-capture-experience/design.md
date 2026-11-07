# Design

## Context

La captura vive en `app/(app)/recipes/new/capture-flow.tsx`, un Client Component grande que ya gestiona modos, validación, duplicados, clave, extracción por SSE, revisión y guardado. El progreso usa `components/capture/extraction-progress.tsx` con `CuttingBoardScene`, una tabla dibujada en perspectiva con el cuchillo rotado. El resto de la app sigue el tema dark editorial: Geist Sans/Mono, Newsreader para titulares, bordes de 1 px, radios de 6–12 px, acento carmesí escaso y `accent-ink` para texto rojo accesible.

`add-social-video-ingestion` está en curso y modifica el mismo `capture-flow.tsx` (nuevas fuentes, etapas, errores y reproductor). Este cambio es solo de presentación y debe aplicarse después para no reescribir dos veces la misma zona.

## Goals / Non-Goals

**Goals:**

- Que la primera pantalla se lea como una comanda de cocina y no como un formulario genérico.
- Sustituir la escena inclinada por una tabla de cortar vista de frente, con un cuchillo cortando un ingrediente.
- Mantener intactos todos los estados y la lógica de extracción.
- Reducir el ruido visual y mejorar la jerarquía y la accesibilidad a 375 px y en escritorio.

**Non-Goals:**

- Rediseñar la revisión, el reproductor o las portadas.
- Cambiar etapas, tiempos, textos de error o la API de extracción.
- Añadir tokens, tipografías, iconos o dependencias nuevas.
- Convertir la escena en el único indicador de progreso.

## Decisions

### 1. Composición «comanda» en dos columnas

La vista inicial se organiza en una rejilla de 12 columnas:

- **Izquierda (5/12)**: etiqueta mono `Nueva comanda`, titular `font-display` a 5xl–6xl, párrafo breve y una nota de servicio con dos datos mono (`01 · Origen`, `Vídeo o texto`). Sin tarjeta de fondo: el aire y la tipografía hacen el trabajo.
- **Derecha (7/12)**: la comanda. Un panel `rounded-card border border-line bg-surface` con una cabecera mono (`Comanda · Captura`), una regla de 1 px, el selector de origen, el campo, la ayuda y la acción principal. El pie del panel contiene la pista de privacidad o el acceso a Ajustes.

No se usan bordes rasgados, sombras ni degradados: la referencia es una comanda real, no un ticket de feria. El único detalle de color es una línea vertical de 2 px en `accent-ink` junto a la etiqueta de la comanda.

**Alternativas consideradas:** tarjeta centrada única (la actual, sin jerarquía); hero de marketing con formulario debajo (aleja la acción); formulario a ancho completo (pierde el foco). Se descartan por legibilidad y coherencia.

### 2. Selector de origen como dos posiciones subrayadas

Los modos dejan de ser botones tipo píldora y pasan a dos etiquetas mono con un subrayado de 2 px en el modo activo. Se mantienen dos estados controlados independientes (`url`, `text`) para que alternar no borre lo escrito, y se usa `aria-pressed` en lugar de un `tablist` porque no hay paneles separados: el mismo formulario cambia de campo.

El foco visible se conserva con el anillo global; el cambio de modo no dispara `submit`.

### 3. Escena frontal con cuchillo y tabla

Se sustituye `CuttingBoardScene` por `FrontBoardScene`, un SVG de 360 × 220 con:

- Tabla en alzado frontal: rectángulo redondeado, canto inferior de 6 px, agujero de agarre y tres vetas horizontales muy tenues.
- Cuchillo de chef en silueta lateral, con hoja y mango diferenciados, colocado sobre la tabla y desplazándose en el plano vertical.
- Ingrediente por etapa: tomate, cebolla o zanahoria, con una cara cortada en `accent-ink` (único uso del acento en la escena).
- Al impactar, una pieza se separa y se desvanece; el cuchillo sube y vuelve a bajar en un ciclo de 2,2 s.

La animación usa solo `transform` y `opacity` con Framer Motion. Con `prefers-reduced-motion` se renderiza una pose estática: cuchillo apoyado, ingrediente entero, sin piezas en el aire.

**Alternativas consideradas:** animación CSS pura (menos control del ciclo y del impacto); Lottie (dependencia y peso); ilustración raster (no escala ni hereda el color). Se mantiene SVG + Framer Motion, ya presentes.

### 4. El progreso sigue siendo textual

La escena es `aria-hidden`. El panel conserva tres señales reales: etiqueta de etapa (`aria-live="polite"`), barra de 2 px con relleno `accent-ink` y pista mono. La barra solo llega al 100 % cuando el resultado ya se recibió; la escena se detiene o se retira entonces.

En móvil la escena se coloca encima del texto con un ancho máximo de 260 px; en escritorio va a la izquierda y el texto a la derecha, con la misma rejilla que la comanda.

### 5. Estados como notas de la comanda

Sin clave, duplicado, error y reintento se renderizan dentro del panel derecho con una regla izquierda de 2 px (`line` o `accent` según gravedad) y sin cambiar la altura reservada del panel (`min-h`). El campo conserva su valor; el foco se mueve al campo solo en errores de validación, no en errores de red. Los mensajes siguen usando `role="alert"` o `role="status"` según corresponda.

### 6. Estructura de componentes

- `components/capture/capture-stage.tsx`: composición izquierda/derecha y responsive.
- `components/capture/source-ticket.tsx`: panel, selector, campo, acción y notas.
- `components/capture/front-board-scene.tsx`: nueva escena; exporta `VARIANT_BY_STAGE`.
- `extraction-progress.tsx`: conserva su API (`stage`, `progress`, `complete`) y pasa a usar la escena nueva.
- `capture-flow.tsx`: solo se reordena el JSX del estado inicial y del progreso; `runExtraction`, duplicados y revisión no se tocan.

### 7. Pruebas y verificación visual

- Componente: conservación de texto entre modos, estados de clave/duplicado/error, foco y `aria-live`.
- Escena: snapshot de estructura y prueba de que con movimiento reducido no hay elementos animados.
- e2e: captura a 375 px y 1280 px, sin desbordamiento; extracción simulada; axe sin violaciones graves.
- Revisión manual de la composición contra el tema (sin tokens nuevos).

## Risks / Trade-offs

- **Conflicto con `add-social-video-ingestion`** → aplicar este cambio después de cerrarlo; la lógica de extracción no se toca y el diff se limita al JSX de presentación.
- **Regresión en un componente grande** → mover la composición a subcomponentes y mantener el estado y los efectos donde están.
- **Animación costosa o molesta** → solo transform/opacity, pausa con movimiento reducido y escena decorativa.
- **La comanda puede sentirse recargada** → una sola regla de acento, una sola acción principal y copy breve; el resto es espacio.
- **El rojo del subrayado o de la cara cortada pierde contraste** → usar `accent-ink` y verificar con la prueba de contraste/axe.

## Migration Plan

Sin migraciones de datos. El cambio se despliega después de `add-social-video-ingestion` y de la revisión visual; no hay estados persistidos que migrar. La reversión es volver al componente y la escena anteriores.
