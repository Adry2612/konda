# Tasks

## 1. Esquema y base de datos

- [x] 1.1 Ampliar `lib/schemas/recipe.ts` con `waitMinutes`, `servings`, `servingsEstimated`, `cookingMethod`, `mainIngredient` y los macros por 100 g con `basis` y `totalGrams`; retirar `tags` del esquema de extracción y actualizar el esquema de fragmentos.
- [x] 1.2 Crear la migración idempotente con `wait_minutes`, `servings`, `servings_estimated`, `cooking_method` y `main_ingredient`, actualizar `create_recipe` y sincronizar `supabase/hosted-setup.sql`.
- [x] 1.3 Actualizar `saveRecipeDraft`, la normalización tolerante de borradores antiguos y `lib/recipes/queries.ts` con los campos nuevos y `tags` vacío en las recetas nuevas.
- [x] 1.4 Añadir pruebas de esquema: valores válidos, comensales fuera de rango, `cookingMethod` desconocido y macros sin `totalGrams`.

## 2. Tiempos

- [x] 2.1 Crear el helper `activeMinutes()` y usarlo en la tarjeta, el detalle y la revisión para que el total se calcule en un solo lugar.
- [x] 2.2 Reescribir las reglas del prompt para separar preparación, cocción y espera, sin sumar marinados ni reposos al total.
- [x] 2.3 Mostrar la espera como dato aparte en el detalle y mantener solo el total activo en la tarjeta.
- [x] 2.4 Añadir pruebas del helper y de la presentación: con espera, sin tiempos y solo preparación.

## 3. Nombres de España

- [x] 3.1 Crear `lib/recipes/spanish-names.ts` con el glosario normalizado y la función que sustituye el nombre y conserva el original en la nota.
- [x] 3.2 Aplicar el glosario tras la extracción (texto, vídeo y fusión de vídeos largos) y añadir al prompt la regla del vocabulario de España.
- [x] 3.3 Añadir pruebas con casos reales: «asado de tira», palta, choclo, frutilla, un nombre ya válido y una nota existente que no se pisa.

## 4. Clasificación y comensales

- [x] 4.1 Añadir al prompt las reglas de tipo de cocinado, ingrediente principal, comensales estimados y la prohibición de etiquetas libres.
- [x] 4.2 Reflejar los campos nuevos en la fusión de `lib/recipes/merge.ts`, con comensales por defecto marcados como estimados.
- [x] 4.3 Mostrar tipo de cocinado, tipo de comida e ingrediente principal en la tarjeta y el detalle, con respaldo a las etiquetas antiguas.
- [x] 4.4 Añadir pruebas de fusión y de presentación de la clasificación.

## 5. Macros por 100 g

- [x] 5.1 Crear `lib/recipes/macros.ts` con `macrosFor` para las vistas por 100 g, por ración y total, y sus casos no disponibles.
- [x] 5.2 Crear el selector de base en el detalle, con el estado recordado en la sesión, la base visible y las opciones desactivadas con explicación.
- [x] 5.3 Mostrar «valores originales» sin selector para los macros antiguos sin base.
- [x] 5.4 Añadir pruebas de conversión y del selector, incluido el caso sin peso total.

## 6. Revisión editable

- [x] 6.1 Hacer editables en la revisión la preparación, la cocción, la espera y los comensales, con validación de rango y aviso de estimado.
- [x] 6.2 Permitir cambiar en la revisión el tipo de cocinado y el ingrediente principal.
- [x] 6.3 Mostrar los macros por 100 g con el selector también en la revisión.
- [x] 6.4 Añadir pruebas de componente de la edición y del guardado con los valores corregidos.

## 7. Textos y verificación

- [x] 7.1 Traducir en `messages/es.json` y `messages/en.json` los textos de tiempos, comensales, clasificación, macros y avisos.
- [x] 7.2 Actualizar `docs/accessibility.md` con los campos editables, el selector de macros y las opciones desactivadas.
- [x] 7.3 Aplicar la migración al proyecto de Supabase y verificar con datos reales que `create_recipe` guarda los campos nuevos y las recetas antiguas siguen leyéndose.
- [x] 7.4 Revisar a 375 px y 1280 px la revisión y el detalle con una receta con espera, y ejecutar `npm run lint`, `npm run typecheck`, `npm run test` y `npm run build`.
