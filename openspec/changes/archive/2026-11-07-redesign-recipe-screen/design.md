# Design

## Context

Ver `proposal.md` — Why.

`app/(app)/recipes/[id]/page.tsx` es un componente de servidor que renderiza una cabecera, el vídeo a todo el ancho y una rejilla de dos columnas (ingredientes+macros | pasos). Los botones de iniciar y eliminar están bajo el título. La revisión (`app/(app)/recipes/new/capture-flow.tsx`) acaba de incorporar campos numéricos editables para preparación, cocción y espera, y esconde la lista larga de ingredientes en un `<details>`. `refine-recipe-data` ya está implementado: aporta `servings`, el desglose de tiempos, los macros por 100 g y la clasificación básica, pero también eliminó las etiquetas. Este cambio sustituye esas dos decisiones: los tiempos pasan a ser de solo lectura y las etiquetas vuelven, curadas.

Next.js de este proyecto tiene cambios de API: antes de escribir componentes de servidor y cliente o de leer `searchParams`, hay que leer la guía correspondiente en `node_modules/next/dist/docs/`.

## Goals / Non-Goals

**Goals:**

- Que el vídeo se quede grande, a la izquierda y siempre centrado en vertical mientras se recorre la receta en escritorio.
- Que la revisión y el detalle se lean como la misma pantalla, con la misma composición y barra de resumen.
- Que las raciones se ajusten con un control claro y cambien las cantidades de forma legible y reversible.
- Que la receta se lea en el orden natural: ingredientes, utensilios, pasos y macros al final.
- Que los tiempos sean un dato de la extracción, no un formulario.
- Que las etiquetas aporten sin convertirse en otro sistema de filtros.

**Non-Goals:**

- Editar tiempos ni recetas guardadas.
- Guardar las raciones elegidas.
- Escalar tiempos de cocción o la potencia del fuego.
- Conversión entre sistemas de medida.
- Filtros por etiqueta.

## Decisions

### 1. Dos columnas: vídeo grande a la izquierda, centrado en vertical

La página usa un contenedor ancho (`max-w-[88rem]`). Desde `xl`, con vídeo, se usa una rejilla `xl:grid-cols-[minmax(0,45fr)_minmax(0,55fr)]` con `gap-x-12`: 45 % para el vídeo y 55 % para el contenido. La columna izquierda contiene el vídeo a gran tamaño: 533 px con una ventana de 1280 px y 590 px a partir de 1440 px. La columna derecha contiene la cabecera y todas las secciones que se desplazan; al empezar cerca del centro de la pantalla, el texto no queda pegado al borde derecho.

El vídeo se envuelve en un contenedor `xl:fixed xl:inset-x-0 xl:top-16` con `h-[calc(100dvh-4rem)]`, un contenedor interno centrado con el mismo ancho que la página y una columna izquierda del 45 % con `flex` y `items-center`. Así el vídeo queda siempre centrado en el área bajo la cabecera de la aplicación, independientemente del scroll, y la columna izquierda de la rejilla queda como espacio reservado. La cabecera y el contenido de la derecha son lo único que se desplaza. En la página de detalle se elimina el enlace «Volver a la biblioteca» para que encima del vídeo no haya nada; el regreso queda en la navegación principal. El vídeo horizontal usa `aspect-video`; el Short se limita con `calc((100dvh - 8rem) * 9 / 16)`.

En móvil hay una sola columna en el orden cabecera, vídeo a ancho completo y contenido; el vídeo no se fija. Sin vídeo no se reserva ningún hueco.

Alternativa descartada: el vídeo centrado sobre el contenido. Tapa la receta al fijarse y el usuario lo quiere grande, a la izquierda y centrado en vertical.

### 2. Cabecera con acciones a la derecha

La cabecera es `flex flex-wrap items-start justify-between gap-4` con el título (`min-w-0 flex-1`) y un grupo de acciones `shrink-0` a la derecha. Cuando no cabe, `flex-wrap` baja las acciones debajo del título. Los botones mantienen sus componentes actuales y `DeleteRecipeButton` conserva la confirmación.

### 3. Barra de tiempo, raciones y dificultad

Justo bajo la descripción se pinta una barra de tres columnas separadas por bordes de 1 px, como la referencia:

- **Izquierda**: tiempo activo en grande (`1h 50min`), con la etiqueta «Activo» y un botón de despliegue que muestra preparación, cocción y espera. Los tiempos se formatean como «10 min» por debajo de una hora y como «1h 20min» a partir de una hora, tanto en la barra como en el desglose y en la duración de los pasos. El desglose es de solo lectura.
- **Centro**: `− [1] +` con la etiqueta «Raciones». En el detalle es el `ServingsStepper`; en la revisión, el mismo control con el valor como texto, sin campo de texto ni flechas nativas. Los objetivos táctiles son de 44 px y los límites se desactivan.
- **Derecha**: dificultad en grande con la etiqueta «Dificultad».

En móvil se mantienen las tres columnas; los textos se reducen y el desglose del tiempo se abre en una fila a ancho completo.

### 4. Estado de raciones en un proveedor de cliente

El detalle sigue siendo un componente de servidor. Un `ServingsProvider` de cliente envuelve el contenido y guarda `{ base, servings }`. De él leen `ServingsStepper`, `ScaledIngredients`, `CookLink` y el indicador de ajuste. El resto se renderiza en el servidor y se pasa como `children`.

La elección se refleja en la URL con `history.replaceState` (`?servings=4`) para que no se pierda al recargar y para que el enlace de Service Mode la lleve consigo. No se guarda en base de datos. Al cargar, un valor no entero, menor que 1 o mayor que 50 se ignora y se usa el de la receta.

### 5. Escalado y formato de cantidades

`lib/recipes/scale.ts` expone `scaleIngredient(ingredient, factor)`, con `factor = servings / base`:

- Cantidad nula → sin cambios.
- Unidades contables (`unidad`, `diente`, `huevo`, `rebanada`…): se redondea a la mitad más cercana; mínimo 1/2.
- Masa y volumen (`g`, `kg`, `ml`, `l`): `g` pasa a `kg` a partir de 1000 y `ml` a `l`; se redondea al múltiplo práctico (5 g bajo 100 g, 10 g hasta 500 g, 25 g después; 5 ml bajo 100 ml, etc.); `kg` y `l` a 2 decimales como máximo.
- Cucharadas y cucharaditas: fracciones de 1/4, 1/2 y 3/4 con el símbolo habitual.
- Cualquier otra unidad: se redondea a 2 decimales y se elimina el cero final.

`formatQuantity(value, unit)` produce el texto con la coma decimal española. Se usa en el detalle, la revisión y el Service Mode.

Cuando `servings ≥ 2 × base` se muestra una nota discreta «ajusta la sal y las especias al gusto».

### 6. Revisión sin tiempos editables, con «Mostrar todos» y la misma composición que el detalle

Se eliminan los tres `input` numéricos de preparación, cocción y espera del flujo de captura. En su lugar se muestra el mismo desglose de solo lectura que en el detalle, dentro de la barra de resumen. Los comensales siguen siendo editables en la revisión porque son la base para escalar; su validación 1–50 se mantiene y el control es el mismo `− valor +` de la barra, con un campo que también admite escritura.

La revisión usa la misma composición que el detalle: `RecipeScreen` coloca la cabecera y las secciones en la columna derecha y el vídeo grande, fijo y centrado en vertical, en la izquierda. `RecipeStatBar` pinta la misma barra de tiempo, raciones y dificultad en ambas pantallas. Solo cambian las acciones de la cabecera («Guardar receta» y «Descartar» frente a «Iniciar Service Mode» y «Eliminar»). La clasificación y las etiquetas se muestran como insignias de texto, sin controles para cambiarlas; los utensilios siguen siendo quitables. Los comensales se ajustan con los botones − y + alrededor del valor, sin campo de texto ni flechas nativas.

El contenido se ordena igual que en el detalle: ingredientes, utensilios, pasos y macros al final. Si hay más de ocho ingredientes, se muestran los primeros ocho y un botón «Mostrar todos» con `aria-expanded` y `aria-controls`. Al pulsarlo se despliega la lista completa y el botón cambia a «Mostrar menos»; no se usa `<details>`.

### 7. Etiquetas curadas, nunca seleccionables

`lib/recipes/tags.ts` define la lista cerrada:

| Etiqueta | Cuándo se aplica |
|---|---|
| `quick` | tiempo activo ≤ 30 min |
| `budget` | ingredientes económicos |
| `vegetarian` | sin carne ni pescado |
| `vegan` | sin ingredientes de origen animal |
| `gluten-free` | sin gluten |
| `lactose-free` | sin lactosa |
| `spicy` | picante |
| `sweet` | dulce |
| `batch-cooking` | pensada para cocinar en cantidad |
| `meal-prep` | pensada para preparar con antelación |

El esquema acepta como máximo cuatro de esos identificadores. El prompt pide elegir solo los que se cumplan y prohíbe inventar otros; el servidor filtra y recorta a cuatro. La fusión de fragmentos hace la unión y vuelve a recortar. `saveRecipeDraft` guarda `draft.tags` en la columna existente en lugar de `[]`.

La interfaz traduce los identificadores conocidos y muestra los antiguos tal cual. Las etiquetas son insignias de texto: no son enlaces, botones, chips quitables ni filtros. Los filtros actuales (comida, estilo, categoría, tiempo) no cambian.

### 8. Servicio de modo de cocina

El enlace «Iniciar» se convierte en `CookLink`, que añade `?servings=N` solo si difiere de la receta. `app/(cook)/recipes/[id]/cook/page.tsx` lee `searchParams.servings`, lo valida y escala los ingredientes antes de pasarlos a `ServiceMode`, que ya los muestra tal cual y solo necesita indicar los comensales y que están ajustados.

### 9. Utensilios

El esquema añade `equipment: string[]` (máximo 12) a los borradores y fragmentos, con el prompt: «lista los utensilios y herramientas necesarios, con nombres de España, sin ingredientes ni repeticiones». `lib/recipes/equipment.ts` normaliza (primera letra en mayúscula, sin duplicados por nombre normalizado y sin elementos que coincidan con ingredientes) y aplica un glosario pequeño de regionalismos (por ejemplo «licuadora» → «batidora de vaso», «olla» → «cacerola»). La fusión de vídeos largos hace la unión de listas.

La revisión muestra los utensilios como chips quitables. El detalle los muestra como lista entre los ingredientes y los pasos. El Service Mode los añade como grupo «Utensilios» a la checklist.

### 10. Base de datos

Una migración idempotente añade `recipes.equipment text[] not null default '{}'` y actualiza `create_recipe` para guardarlo. `hosted-setup.sql` se sincroniza y `queries.ts` expone `equipment`. Las etiquetas reutilizan la columna `tags` existente; no hay migración de etiquetas.

### 11. Interacción con otros cambios

- **`refine-recipe-data`** (archivado e implementado): este cambio mantiene `servings`, el desglose de tiempos y los macros por 100 g, pero revierte la edición de tiempos y la eliminación de etiquetas.
- **`add-recipe-images`**: cuando hay vídeo, el vídeo grande de la columna izquierda ocupa el protagonismo y la portada solo se usa en las tarjetas. Hay que ajustar su escenario «Receta con portada y vídeo» antes de implementarlo.
- **`add-chef-modes`**: la narración sustituye al texto de los pasos dentro de la columna; no afecta a la composición.

### 12. Nombres y cantidades de los ingredientes

El prompt de extracción (`EXTRACTION_RULES` y `FRAGMENT_RULES` de `lib/ai/gemini.ts`) obliga a traducir ingredientes y utensilios al español de España aunque la fuente esté en otro idioma, a incluir solo los ingredientes que se usan en la receta y a extraer la cantidad y la unidad cuando la fuente las menciona, incluso si están dichas en voz alta. «Al gusto» queda reservado para sal, pimienta y especias sin cantidad. Al final de la extracción se sigue aplicando `applySpanishNames` para los regionalismos que el modelo no normalice.

### 13. Información nutricional

`MacroSelector`, que comparten detalle y revisión, muestra siempre los cuatro macros con sus nombres completos (Calorías, Proteínas, Carbohidratos y Grasas) y la marca «Estimado». La información adicional —las bases por 100 g, por ración y total, el peso total estimado y las notas— se despliega con un botón con `aria-expanded` y `aria-controls`. Los macros antiguos sin base se muestran como «Valores originales» y su nota dentro del desplegable.

## Risks / Trade-offs

- **Una columna derecha estrecha hace que el título y la barra se aprieten** → la rejilla solo se activa desde `xl` y reparte el ancho al 55 % para el contenido (unos 651 px a 1280 px), de modo que el texto tiene sitio y la barra de raciones cabe con holgura.
- **El vídeo fijo ocupa gran parte de la altura** → se centra en vertical dentro del espacio bajo la cabecera, el Short se limita en altura y en móvil se desplaza con la página.
- **Escalar linealmente no siempre es correcto** (sal, levaduras, especias) → nota de ajuste al gusto a partir de ×2 y el original siempre a un toque.
- **Redondeos que cambian la proporción en repostería** → redondeo a pasos prácticos y vista original disponible; no se escalan tiempos.
- **Una lista de etiquetas cerrada puede quedarse corta** → es fácil de ampliar en `lib/recipes/tags.ts`, y las etiquetas no bloquean ninguna función.
- **Utensilios inferidos por el modelo pueden fallar** → se pueden quitar en la revisión y se omiten si no hay.
- **El modelo puede dejar ingredientes en el idioma original o cantidades sin extraer** → el prompt lo prohíbe explícitamente, el glosario de `spanish-names.ts` se aplica al final y la revisión muestra el resultado antes de guardar para poder descartarlo.

## Migration Plan

Aplicar la migración (columna `equipment`, con valor por defecto vacío) en Supabase. Rollback: la columna se ignora y el detalle recupera la composición anterior. Las etiquetas no necesitan migración.

## Open Questions

Ninguna que cambie el alcance. La proporción entre las dos columnas, la altura máxima del vídeo sticky y el punto de corte (`xl`) se confirman con capturas a 1280 px, 1024 px y 375 px.
