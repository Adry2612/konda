# Proposal

## Why

Las recetas usan un lenguaje técnico —mise en place, juliana, desglasar, reducir, templar— que no siempre se entiende, y hoy Konda no explica nada: la persona sale de la receta para buscarlo o cocina a ciegas. El vocabulario es parte de la cocina, no un anexo, y debe poder consultarse sin perder el hilo de la receta.

Este cambio añade un lexicón culinario curado, bilingüe y determinista: una sección propia para explorarlo y anotaciones discretas dentro de las recetas, sin depender de la IA ni gastar cuota.

## What Changes

- **Catálogo curado**: vocabulario y técnicas en un catálogo versionado dentro del repositorio, con término, alias, categoría y definición en español e inglés. Sin generación por IA y sin base de datos nueva.
- **Sección separada**: nueva ruta `/glossary` con buscador, filtros «Todo / Vocabulario / Técnicas» y entradas editoriales; enlace «Glosario» en la navegación principal.
- **Anotaciones en la receta**: los términos conocidos se subrayan con una pincelada de tinta carmesí (texto en tinta) en descripción, ingredientes, pasos y mise en place, tanto en el detalle como en la revisión del borrador.
- **Definición al alcance**: al pasar el ratón, enfocar o tocar el término se abre un popover pequeño con el término, su tipo, la definición y un enlace a su entrada del glosario. Se cierra con Escape, con clic fuera y al perder el foco; en móvil se ancla como hoja inferior.
- **Vídeo de ejemplo en las técnicas**: las técnicas pueden incluir un vídeo de YouTube verificado, preferentemente de avozmechef, con miniatura, título, autor y marcas de tiempo cuando la técnica aparece dentro de una receta. Si avozmechef no tiene un tutorial que la explique, se usa otra fuente verificada. Se reproduce en un diálogo y el iframe solo se carga al abrirlo.
- **Coincidencia determinista**: normalización sin acentos, alias explícitos para flexiones habituales, prioridad a la coincidencia más larga y sin anidar anotaciones. Funciona retroactivamente con todas las recetas guardadas.
- **Accesibilidad**: el término es un botón en línea con `aria-expanded` y `aria-describedby`, foco visible y sin convertir la lectura en una trampa de teclado.
- **Fuera de alcance**: definiciones generadas por IA, edición o alta de términos por la persona, glosario por receta, pronunciación de audio, subida de vídeos propios, más de un vídeo por técnica y traducción automática de recetas.

## Capabilities

### New Capabilities

- `culinary-lexicon`: catálogo bilingüe de vocabulario y técnicas, sección de consulta, coincidencia y presentación de definiciones.

### Modified Capabilities

- `interface-foundation`: la navegación principal incorpora el acceso al glosario.
- `recipe-library`: el detalle de la receta anota los términos del lexicón.
- `recipe-ingestion`: la revisión del borrador anota los términos del lexicón.

## Impact

- Nuevo `lib/glossary/{catalog,matcher}.ts`, `components/glossary/{annotated-text,term-popover,glossary-video}.tsx` y `app/(app)/glossary/page.tsx`.
- Integración en `components/recipe/scaled-ingredients.tsx`, `components/chef-modes/recipe-steps.tsx`, detalle de receta y revisión de captura.
- `components/app-shell/main-nav.tsx` y `messages/{es,en}.json`.
- Pruebas del matcher, del popover, del vídeo, de la página y e2e de anotación, filtros y reproducción; revisión de axe y teclado.
- Sin migraciones ni dependencias nuevas. Dependencia de secuencia: comparte detalle y revisión con `add-social-video-ingestion`; implementar después.
