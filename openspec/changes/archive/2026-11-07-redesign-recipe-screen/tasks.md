# Tasks

## 1. Escalado de cantidades

- [x] 1.1 Leer la guía de componentes de servidor y cliente, y de `searchParams`, de la versión de Next.js instalada en `node_modules/next/dist/docs/` antes de escribir los componentes nuevos.
- [x] 1.2 Crear `lib/recipes/scale.ts` con `scaleIngredient` y `formatQuantity`: cantidades nulas intactas, unidades contables a la mitad más cercana, cambio g↔kg y ml↔l, pasos de redondeo prácticos, fracciones de cucharada y coma decimal española.
- [x] 1.3 Usar `formatQuantity` en el detalle, la revisión y el Service Mode para que el formato sea idéntico en los tres.
- [x] 1.4 Añadir pruebas del escalado: duplicar, reducir a la mitad, 1500 g a 1,5 kg, medio huevo, 1/4 de cucharadita, cantidad nula, factor 1 y valores límite.

## 2. Barra de tiempo, raciones y dificultad

- [x] 2.1 Crear `ServingsProvider` con el valor base y el elegido, validación de rango 1–50 y sincronización con `?servings=` mediante `history.replaceState`.
- [x] 2.2 Crear `ServingsStepper` con botones − y +, valor anunciado, objetivos táctiles de al menos 44 px y límites desactivados; colocarlo en la columna central de la barra de resumen.
- [x] 2.3 Crear la barra de resumen de tres columnas: tiempo activo con desglose de preparación, cocción y espera de solo lectura, selector de raciones y dificultad; conservar las tres columnas en móvil.
- [x] 2.4 Crear `ScaledIngredients` con la nota de ajustar sal y especias a partir de ×2, y mostrar el selector desactivado con explicación cuando la receta no tiene comensales.
- [x] 2.5 Crear `CookLink`, que añade `?servings=N` solo cuando difiere de la receta.
- [x] 2.6 Añadir pruebas de componente: aumentar y disminuir, límites, volver al original, receta sin comensales, valor de URL inválido y desglose de tiempo sin edición.

## 3. Composición de la pantalla

- [x] 3.1 Reestructurar `app/(app)/recipes/[id]/page.tsx` en dos columnas desde `xl`: vídeo grande a la izquierda y cabecera con el contenido a la derecha; una sola columna cuando no haya vídeo.
- [x] 3.2 Fijar el vídeo en la columna izquierda, centrado en vertical en la ventana, con la columna izquierda reservada y solo el contenido de la derecha haciendo scroll; limitar la altura de los Shorts y, en móvil, mostrarlo a ancho completo después de la cabecera y sin fijar.
- [x] 3.3 Reorganizar la cabecera con el título a la izquierda y las acciones de iniciar y eliminar a la derecha, con paso a debajo del título en pantallas estrechas.
- [x] 3.4 Ordenar el contenido: descripción, barra de resumen, ingredientes, utensilios, pasos, macros y origen.
- [x] 3.5 Añadir pruebas de renderizado del orden y un e2e que compruebe que el vídeo sigue visible, grande, a la izquierda y centrado en vertical tras desplazarse, y que los macros quedan después de los pasos.

## 4. Tiempos fijos, etiquetas y revisión

- [x] 4.1 Quitar los campos editables de preparación, cocción y espera de la revisión y sustituirlos por el desglose de solo lectura y el total activo; mantener editables los comensales con su validación.
- [x] 4.2 Crear `lib/recipes/tags.ts` con la lista cerrada de etiquetas relevantes y la normalización que descarta las desconocidas y recorta a cuatro.
- [x] 4.3 Devolver `tags` al esquema de borrador y fragmento, al prompt de extracción y a la fusión; guardar `draft.tags` en lugar de una lista vacía.
- [x] 4.4 Mostrar las etiquetas como insignias de texto en la revisión, la tarjeta y el detalle, sin botones, enlaces ni filtros; mostrar las etiquetas antiguas tal cual.
- [x] 4.5 Reordenar la revisión como el detalle: ingredientes, utensilios, pasos y macros al final.
- [x] 4.6 Sustituir el bloque `<details>` de ingredientes por los primeros ocho y un botón «Mostrar todos» con `aria-expanded` y `aria-controls`, que cambia a «Mostrar menos».
- [x] 4.7 Añadir pruebas: tiempos sin campos editables, etiquetas filtradas y no interactivas, orden de la revisión y expansión de ingredientes.
- [x] 4.8 Reutilizar `RecipeScreen` y `RecipeStatBar` en el detalle y en la revisión para que compartan composición, cabecera, vídeo fijo y barra de resumen; solo cambian las acciones («Guardar receta» y «Descartar»).
- [x] 4.9 Mostrar la clasificación y las etiquetas de la revisión como insignias de texto, sin controles para cambiarlas.
- [x] 4.10 Sustituir el campo numérico de raciones por el control − valor +, con el valor centrado y sin flechas nativas.
- [x] 4.11 Formatear los tiempos como «10 min» y «1h 20min» en la barra, el desglose, los pasos y el recetario.
- [x] 4.12 Reforzar el prompt para traducir ingredientes y utensilios al español de España, mantener la lista coherente con la receta y extraer cantidades habladas.
- [x] 4.13 Mostrar siempre los macros con nombres completos y plegar la información adicional (bases, peso total y notas) en detalle y revisión.

## 5. Utensilios

- [x] 5.1 Añadir `equipment` a `lib/schemas/recipe.ts` (borrador y fragmento) y al prompt de `lib/ai/gemini.ts` con la regla de nombres de España y sin ingredientes.
- [x] 5.2 Crear `lib/recipes/equipment.ts` con la normalización, el filtro de ingredientes y el glosario de regionalismos, y reflejar la unión de listas en `lib/recipes/merge.ts`.
- [x] 5.3 Crear la migración idempotente con `recipes.equipment text[]`, actualizar `create_recipe` y sincronizar `supabase/hosted-setup.sql`.
- [x] 5.4 Actualizar `saveRecipeDraft`, la normalización de borradores antiguos y `lib/recipes/queries.ts`.
- [x] 5.5 Mostrar los utensilios como chips quitables en la revisión y como lista entre los ingredientes y los pasos, omitiendo la sección cuando no hay.
- [x] 5.6 Añadir pruebas de normalización, glosario, fusión, guardado y presentación.

## 6. Service Mode

- [x] 6.1 Leer y validar `servings` en `app/(cook)/recipes/[id]/cook/page.tsx` y escalar los ingredientes antes de pasarlos a `ServiceMode`.
- [x] 6.2 Indicar en el Service Mode los comensales elegidos y que las cantidades están ajustadas.
- [x] 6.3 Añadir el grupo «Utensilios» a la checklist de preparación, marcable y contado en el progreso.
- [x] 6.4 Añadir pruebas: cantidades escaladas, valor inválido, sin ajuste, utensilios marcables y progreso conjunto.

## 7. Textos y verificación

- [x] 7.1 Traducir en `messages/es.json` y `messages/en.json` los textos de la barra, el desglose de tiempo, las raciones, las etiquetas curadas, «Mostrar todos» y los utensilios.
- [x] 7.2 Actualizar `docs/accessibility.md` con la barra de resumen, el vídeo sticky, el orden de lectura, las etiquetas no interactivas y el botón de ingredientes.
- [x] 7.3 Aplicar la migración en Supabase y verificar con datos reales que se guardan los utensilios y las etiquetas, y que las recetas antiguas siguen mostrándose.
- [x] 7.4 Revisar a 1280 px, 1024 px y 375 px una receta con un Short y otra con vídeo horizontal: vídeo grande, fijo a la izquierda y centrado en vertical, barra de resumen, orden, etiquetas, ingredientes expandibles y Service Mode con raciones ajustadas.
- [x] 7.5 Ejecutar `npm run lint`, `npm run typecheck`, `npm run test` y `npm run build`.
