# Proposal

## Why

La pantalla de una receta sigue siendo una página de una columna con el vídeo a todo el ancho, los botones debajo del título, los ingredientes y los pasos repartidos en dos columnas y las macros en medio del contenido. Al bajar a los pasos, el vídeo desaparece. Además, la revisión incorporó campos editables de tiempo que no deben serlo: los tiempos salen de la extracción y son fijos. Las etiquetas se eliminaron por completo cuando bastaba con descartar las que no aportan, y la lista larga de ingredientes se esconde en un desplegable en lugar de ofrecer un botón para verla entera.

## What Changes

- **Vídeo grande, fijo a la izquierda y siempre centrado en vertical**: el vídeo ocupa la mitad izquierda de la página y se queda fijo, centrado verticalmente en el área bajo la cabecera, mientras todo lo demás hace scroll en la mitad derecha. En móvil aparece a ancho completo después de la cabecera y no se fija. Los Shorts se limitan en altura para dejar sitio al contenido.
- **La revisión es la misma pantalla que el detalle**: ambas comparten la composición, la cabecera, la barra de resumen y el orden de las secciones. Solo cambia la acción principal: «Guardar receta» y «Descartar» en la revisión, «Iniciar Service Mode» y «Eliminar» en el detalle. La clasificación y las etiquetas se ven como texto, sin controles para cambiarlas; las raciones se ajustan solo con los botones − y +.
- **Cabecera con acciones a la derecha**: título a la izquierda; «Iniciar Service Mode» y «Eliminar» a la derecha, con `space-between`; en pantallas estrechas bajan debajo del título.
- **Barra de resumen como la referencia**: bajo la descripción, tres columnas con tiempo activo (con su desglose de preparación, cocción y espera), selector de raciones con − / valor / + y dificultad. El selector recalcula las cantidades de los ingredientes. Los tiempos se leen como «10 min» o «1h 20min».
- **Ingredientes en español y coherentes**: la extracción traduce los nombres al español de España, incluye solo los ingredientes que usa la receta y guarda la cantidad y la unidad cuando la fuente las menciona; «al gusto» queda para sal, pimienta y especias sin cantidad.
- **Información nutricional plegable**: los macros usan sus nombres completos (Calorías, Proteínas, Carbohidratos y Grasas) y están siempre visibles; la información adicional (bases por 100 g, por ración y total, peso total y notas) se reúne en un desplegable.
- **Orden de la receta**: ingredientes primero; después utensilios y pasos; las macros al final. La descripción y la barra de resumen van antes y el origen cierra la página.
- **Tiempos fijos**: la extracción sigue separando preparación, cocción y espera, pero la revisión y el detalle solo los muestran; no hay campos editables de tiempo.
- **Etiquetas curadas**: se recuperan las etiquetas, limitadas a una lista cerrada de etiquetas relevantes y a un máximo de cuatro; las que no aportan se descartan. Se muestran como texto, sin selección, sin botones y sin filtros por etiqueta.
- **Lista de ingredientes con «Mostrar todos»**: si la lista es larga, la revisión muestra los primeros y un botón para desplegar el resto; se elimina el bloque desplegable.
- **Utensilios necesarios**: la extracción incluye las herramientas con nombres de España; se ven en revisión, detalle y Service Mode.
- Fuera de alcance: editar tiempos o recetas guardadas, guardar las raciones elegidas, escalar tiempos de cocción y la carta con varios platos.

## Capabilities

### New Capabilities

Ninguna.

### Modified Capabilities

- `recipe-library`: composición con el vídeo grande fijo a la izquierda y centrado en vertical, barra de tiempo/raciones/dificultad, orden ingredientes→macros y etiquetas visibles no interactivas.
- `recipe-ingestion`: tiempos fijos, etiquetas curadas, revisión con botón «Mostrar todos», utensilios, ingredientes en español con cantidades y la misma composición que el detalle.
- `cooking-session`: raciones ajustadas y utensilios en la checklist de preparación.

## Impact

- `app/(app)/recipes/[id]/page.tsx`: composición en dos columnas con el vídeo grande, fijo a la izquierda y centrado en vertical, y el contenido a la derecha.
- `app/(app)/recipes/new/capture-flow.tsx`: revisión con la misma composición que el detalle, clasificación y etiquetas de solo lectura, control de raciones − valor +, tiempos formateados y botón «Mostrar todos».
- Nuevos componentes compartidos `RecipeScreen`, `RecipeVideo` y `RecipeStatBar`; `MacroSelector` pasa a ser un desplegable con los nombres completos de los macros.
- Nuevos componentes de cliente para raciones (`ServingsProvider`, selector en la barra, lista de ingredientes escalada, enlace al Service Mode).
- Nuevo `lib/recipes/scale.ts` (escalado y formato de cantidades), `lib/recipes/equipment.ts` (utensilios), `lib/recipes/tags.ts` (lista cerrada de etiquetas) y `lib/recipes/time.ts` (formato de tiempos).
- `components/library/recipe-card.tsx`: etiquetas curadas y clasificación.
- `lib/schemas/recipe.ts`, `lib/ai/gemini.ts`, `lib/recipes/merge.ts`, `app/(app)/recipes/new/actions.ts` y `lib/recipes/queries.ts`.
- `app/(cook)/recipes/[id]/cook/page.tsx` y `service-mode.tsx`: raciones y utensilios.
- Migración: columna `equipment text[]`; la columna `tags` ya existe y se reutiliza.
- `messages/es.json`, `messages/en.json`, `docs/accessibility.md` y pruebas.
- **Depende de `refine-recipe-data`** (ya implementado): reutiliza `servings`, el desglose de tiempos y los macros. Este cambio sustituye su edición de tiempos y su eliminación de etiquetas.
- **Relación con `add-recipe-images`**: cuando hay vídeo, el vídeo ocupa la columna izquierda y la portada solo se usa en las tarjetas. Hay que ajustar el escenario «Receta con portada y vídeo» de ese cambio.
