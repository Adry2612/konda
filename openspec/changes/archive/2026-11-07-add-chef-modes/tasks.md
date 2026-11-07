# Tasks

## 1. Catálogo y preferencia

- [x] 1.1 Crear `lib/chef-modes/catalog.ts` con el modo `bear`, sus cuatro personajes, su nombre y la etiqueta de dificultad temática.
- [x] 1.2 Crear `lib/chef-modes/preference.ts` con lectura, escritura y suscripción de `konda.chefMode` en `localStorage`, siguiendo el patrón de las credenciales de IA.
- [x] 1.3 Añadir el bloque «Modos» en Ajustes con un interruptor accesible, su descripción y la persistencia entre sesiones.
- [x] 1.4 Añadir pruebas de la preferencia (valor por defecto, activar, recargar, valor corrupto) y del interruptor.

## 2. Narración

- [x] 2.1 Definir el tipo `StyledRecipe` y su esquema de validación, y añadir `styled` opcional al borrador sin tocar el esquema que ve Gemini.
- [x] 2.2 Crear `lib/chef-modes/validate.ts`: un paso por paso original, personaje del catálogo, conservación de números por paso con respaldo al texto original, descarte total si falla más de la mitad y límite de la frase de cierre.
- [x] 2.3 Añadir pruebas de validación: temperatura y tiempo conservados, valor perdido, número de pasos distinto, personaje desconocido y cierre demasiado largo.
- [x] 2.4 Añadir `narrateRecipe` al contrato del proveedor y a `lib/ai/gemini.ts`, con el prompt adaptado (sin ficha técnica, con las reglas de estilo, la asignación de personajes y la prohibición de inventar datos), y actualizar el proveedor de ejemplo.
- [x] 2.5 Añadir pruebas del proveedor con respuestas simuladas: narración válida, JSON inválido y tiempo agotado.

## 3. Integración en la extracción

- [x] 3.1 Leer la cabecera `x-chef-mode` en `lib/ai/handler.ts` y llamar a `narrateRecipe` tras la extracción y la fusión, una vez por borrador, con su propio tiempo máximo.
- [x] 3.2 Garantizar que cualquier fallo de la narración deja `styled` en `null` sin cambiar el resultado ni el estado de la extracción, y que sin cabecera no se hace ninguna llamada extra.
- [x] 3.3 Enviar la cabecera desde `capture-flow.tsx` solo con el modo activo y conservar `styled` hasta guardar.
- [x] 3.4 Añadir pruebas del handler: modo activo con narración válida, con fallo del proveedor y modo desactivado sin llamada adicional.

## 4. Persistencia

- [x] 4.1 Crear la migración idempotente con `recipes.styled jsonb`, actualizar `create_recipe` y sincronizar `supabase/hosted-setup.sql`.
- [x] 4.2 Actualizar `saveRecipeDraft` y `lib/recipes/queries.ts` para guardar y leer `styled`, tolerando recetas sin él.
- [x] 4.3 Añadir pruebas de guardado y lectura con y sin narración.

## 5. Vistas

- [x] 5.1 Mostrar personaje (como texto), instrucción narrada, control «Ver original» y frase de cierre en la revisión.
- [x] 5.2 Mostrar lo mismo en el detalle, con la etiqueta de dificultad temática solo en presentación, y volver a la vista original al desactivar el modo.
- [x] 5.3 Mostrar personaje e instrucción narrada en el Service Mode manteniendo el temporizador con la duración original.
- [x] 5.4 Añadir pruebas de componente: modo activo con y sin narración, acceso al texto original, modo desactivado y temporizador intacto.

## 6. Textos y verificación

- [x] 6.1 Traducir en `messages/es.json` y `messages/en.json` los textos de Ajustes, personajes, dificultad temática, «Ver original» y avisos.
- [x] 6.2 Actualizar `docs/accessibility.md` con el interruptor, los nombres de personaje como texto y el acceso al original.
- [x] 6.3 Aplicar la migración al proyecto de Supabase y verificar con datos reales que una receta se guarda y se lee con y sin narración.
- [x] 6.4 Revisar a 375 px y 1280 px la revisión, el detalle y el Service Mode con el modo activo, y ejecutar `npm run lint`, `npm run typecheck`, `npm run test` y `npm run build`.
