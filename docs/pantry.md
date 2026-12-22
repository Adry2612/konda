# Despensa e ingredientes

## Alta de ingredientes

El alta vive en `/pantry`. El nombre es obligatorio; la cantidad y la unidad son
opcionales. El servidor normaliza el nombre con `normalizeIngredientName`
(minúsculas, sin acentos, espacios colapsados y última palabra en singular) y la
base de datos evita duplicados por `(user_id, normalized_name)`.

## Sugerencias

Mientras se escribe el nombre, el campo ofrece un combobox con dos fuentes:

1. **Historial propio**: nombres distintos que ya aparecen en las recetas del
   usuario y en su propia despensa.
2. **Catálogo curado**: lista revisable de ingredientes comunes en
   `lib/ingredients/catalog.ts`, con forma en español e inglés y alias.

El historial tiene prioridad y conserva la forma que la persona ya usa. Si un
nombre del historial comparte la misma forma normalizada que una entrada del
catálogo, se muestra una sola vez. Las sugerencias se filtran por prefijo o
subcadena sin distinguir mayúsculas ni acentos y se limitan a ocho opciones.

Elegir una sugerencia rellena su nombre canónico. No elegir ninguna no bloquea el
alta: cualquier nombre libre se guarda y se normaliza igual.

## Teclado y accesibilidad

- El campo es un `combobox` con `aria-expanded`, `aria-controls` y
  `aria-activedescendant`.
- Flecha abajo y flecha arriba mueven la opción activa; Intro elige; Escape
  cierra; Tab y salir del campo también cierran.
- El listado es un `listbox` con opciones `aria-selected` y un nombre accesible
  («Sugerencias de ingredientes»).
- Sin coincidencias no se muestra un listado vacío y el campo sigue aceptando el
  texto libre.

## Datos y límites

La consulta de historial lee `recipe_ingredients` y `pantry_items` con la sesión
de la persona; RLS limita ambas tablas a sus propios datos. Se piden como máximo
500 filas por tabla, se deduplica por `normalized_name` y se envían como máximo
200 nombres al cliente. No hay tabla, migración ni dependencia nueva.

## Verificación

```bash
npx vitest run tests/unit/ingredient-catalog.test.ts \
  tests/unit/ingredient-queries.test.ts \
  tests/unit/components/ingredient-combobox.test.tsx \
  tests/unit/components/pantry-manager.test.tsx
npx playwright test tests/e2e/pantry.spec.ts
```
