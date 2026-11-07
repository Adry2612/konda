# Tasks

## 1. Esquema de base de datos

- [x] 1.1 Crear la migración con el enum `dish_category` (14 valores), la columna `recipes.category` con default `other`, el índice `(user_id, category)` y `recipe_ingredients.first_step` con `check >= 1`; verificar aplicándola al proyecto y consultando `information_schema.columns`.
- [x] 1.2 Rellenar las recetas existentes con la heurística de título, descripción y etiquetas; verificar con una consulta de recuento por categoría y comprobar que ninguna fila queda con categoría nula.
- [x] 1.3 Actualizar `create_recipe` para guardar `category` y `first_step` por ingrediente; verificar creando un borrador de prueba y leyendo ambas columnas.
- [x] 1.4 Recrear `list_recipes` con `category_filter public.dish_category default null`, manteniendo búsqueda y resto de filtros; verificar que sin el parámetro devuelve lo mismo que antes y con una categoría solo esa.
- [x] 1.5 Comprobar que las políticas RLS existentes cubren la columna nueva sin cambios y que `create_recipe` sigue siendo `security invoker`; verificar con una lectura desde una sesión de otro usuario.

## 2. Contrato de la IA y guardado

- [x] 2.1 Añadir `category` a `recipeDraftSchema` con el enum compartido y `firstStep` nullable a `ingredientSchema`; verificar con pruebas de valores válidos, categoría desconocida y paso cero o negativo.
- [x] 2.2 Actualizar el prompt y el esquema que recibe Gemini para pedir categoría, orden de aparición y primer paso; verificar con una prueba del payload enviado y con una extracción simulada que los campos llegan.
- [x] 2.3 Implementar `capitalizeIngredientName` y aplicarlo en `saveRecipeDraft` y en la lectura de recetas; verificar con pruebas de «tomate», «sal fina» y un nombre ya capitalizado.
- [x] 2.4 Descartar en el servidor los `firstStep` mayores que el número de pasos antes de guardar; verificar con una prueba de un borrador con paso 9 y tres pasos.

## 3. Biblioteca y recetario

- [x] 3.1 Añadir la categoría a `LibraryFilters`, al parseo de la URL y a `filtersToParams`, y renombrar la etiqueta visible de «Tipo de plato» a «Estilo» sin cambiar `dishType`; verificar con pruebas de ida y vuelta de parámetros.
- [x] 3.2 Implementar el agrupado por categoría con orden fijo y solo grupos no vacíos, y aplicarlo en la página cuando no haya búsqueda ni categoría; verificar con pruebas de agrupación y una búsqueda que devuelve una cuadrícula plana.
- [x] 3.3 Añadir el selector de categoría y su chip de filtro activo a `LibraryFiltersForm`; verificar con una prueba de componente que al elegir una categoría se actualiza la URL y que el chip la limpia.

## 4. Detalle y revisión

- [x] 4.1 Mostrar «Paso N» junto al ingrediente en el detalle y capitalizar los nombres al leer; verificar con una prueba de componente de una receta con paso y otra sin él.
- [x] 4.2 Añadir el selector de categoría y la marca «Paso N» en la revisión de la captura, con el valor sugerido por la IA; verificar con pruebas de que la categoría elegida viaja al guardar y de que el paso fuera de rango no se muestra.

## 5. Revisión compacta y macros

- [x] 5.1 Mover el encabezado de `app/(app)/recipes/new/page.tsx` a `CaptureFlow` para que en la revisión el título sea el nombre de la receta; verificar que la fase de captura conserva su título y subtítulo.
- [x] 5.2 Reorganizar la revisión a dos columnas como máximo (vídeo y contenido), quitar el bloque de origen y agrupar tiempo, dificultad, categoría y macros en una fila compacta; verificar con una captura a 1280 px y 375 px.
- [x] 5.3 Colocar los ingredientes bajo los pasos en un bloque plegable, abierto con diez ingredientes o menos; verificar con un borrador corto y otro largo.
- [x] 5.4 Hacer `macros` obligatorio en `recipeDraftSchema` y pedir en el prompt una estimación a partir de los ingredientes; verificar con pruebas de esquema, con la extracción simulada y con la revisión mostrando los cuatro valores.

## 6. Textos y verificación

- [x] 6.1 Traducir las 14 categorías y los textos nuevos en ES/EN, y ajustar «Estilo»; verificar con la prueba de paridad de claves.
- [x] 6.2 Aplicar la migración al proyecto de Supabase, sembrar recetas de varias categorías y revisar el listado agrupado y el filtro con datos reales; registrar los recuentos por categoría.
- [x] 6.3 Ejecutar `npm run lint`, `npm run typecheck`, `npm run test` y `npm run build`; verificar que todo termina en verde.
- [x] 6.4 Revisar a 375 px y 1280 px el recetario agrupado, el filtro y el detalle con «Paso N»; adjuntar una captura al resumen.
- [x] 6.5 Actualizar `docs/accessibility.md` con los encabezados de grupo y la referencia de paso; verificar que coinciden con la interfaz.

## Workflow follow-up

- Archivar el cambio y comprobar que `openspec validate --all --strict` sigue pasando.
- Revisar la lista de categorías con datos reales y decidir si alguna sobra o falta antes de dar la taxonomía por cerrada.
