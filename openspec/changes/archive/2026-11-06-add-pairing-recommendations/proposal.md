# Proposal

## Why

Una receta termina en el plato, pero la decisión real sigue abierta: qué vino, cerveza o bebida sin alcohol lo acompaña y qué guarnición lo redondea. Las recomendaciones genéricas de internet no conocen la receta concreta, y elegir por precio sin criterio suele arruinar el maridaje. Konda ya entiende el plato —ingredientes, método, intensidad, salsa— y puede convertir esa información en una recomendación explicada, con opciones para distintos presupuestos.

El cambio también deja preparado el motor para el futuro menú completo: la misma lógica podrá recibir varios platos y proponer una progresión, sin rehacer el modelo.

## What Changes

- **Perfil del plato inferido una vez**: la IA lee la receta y devuelve un perfil estructurado (peso, grasa, acidez, dulzor, picante, umami, ahumado, salinidad, salsa, proteína dominante y momento del menú). El perfil se guarda y se muestra para que la recomendación sea comprensible.
- **Motor determinista de maridaje**: reglas explícitas puntúan estilos de bebida y acompañamientos a partir del perfil. El mismo perfil produce siempre la misma recomendación y cada punto viene con su motivo, presentado como un párrafo detallado. El precio MUST NOT influir en la puntuación del estilo.
- **Catálogo curado y bilingüe**: estilos de vino con uva y denominación, cervezas, sidras, cócteles clásicos, bebidas sin alcohol y acompañamientos de comida. Las botellas de referencia llevan código de barras, tramo de precio y tiendas solo cuando se han verificado.
- **Seis tramos de presupuesto**: hasta 5 €, 5–10 €, 10–25 €, 25–50 €, 50–100 € y más de 100 €. Solo se muestran los tramos con referencias disponibles; un tramo vacío no aparece.
- **Filtro de tienda**: Mercadona, Lidl u otras, únicamente cuando la referencia está verificada. La cobertura de supermercado será parcial y se indicará la fecha de revisión.
- **Imágenes de botella**: foto real por código de barras desde Open Food Facts, con atribución, y una ilustración propia de Konda por tipo de bebida cuando no haya foto. Nunca queda un hueco.
- **Bloque «Para acompañar»** en el detalle de la receta, con pestañas de bebidas, acompañamientos y postres, perfil visible, presupuesto por tramos disponibles, filtros, opción sin alcohol siempre presente, interruptor para ocultar alcohol y aviso de consumo responsable. Los acompañamientos y postres salen de las recetas de la persona; si no encaja ninguna, no se fuerza una sugerencia.
- **Generación automática y persistencia**: al abrir una receta sin recomendaciones se genera automáticamente con la clave del usuario y un skeleton mientras carga; se guarda por receta e idioma, se puede regenerar y funciona con recetas antiguas.
- **Preparado para menús**: el motor aceptará una lista de perfiles de plato; la agrupación en entrantes, principales y postres queda fuera de este cambio.
- **Fuera de alcance**: precios o stock en tiempo real, enlaces de compra, recomendaciones personalizadas por historial, maridaje generado libremente por IA y la interfaz de menús.

## Capabilities

### New Capabilities

- `pairing-recommendations`: perfil del plato, reglas de maridaje, catálogo curado de bebidas, acompañamientos y postres de la biblioteca, presupuesto, tiendas verificadas, imágenes y presentación del bloque.

### Modified Capabilities

- `recipe-library`: el detalle de la receta incorpora el bloque de recomendaciones y conserva las ya generadas.

## Impact

- Nuevo `lib/pairings/` con perfil, catálogo, motor de reglas, generación, imágenes, candidatos de recetas y verificación de botellas.
- Nuevos `app/api/ai/pairings/route.ts` y `app/api/pairings/bottle-image/route.ts`; componentes del bloque en `components/pairings/`.
- `lib/ai/types.ts`, `lib/ai/gemini.ts` y `lib/ai/example-provider.ts` con una operación de perfil de maridaje; `docs/ai-provider.md`.
- Migración `recipe_pairings` con RLS, `create_recipe` sin cambios y `supabase/hosted-setup.sql` sincronizado; `RecipeDetail` y el detalle de la receta. La recomendación guarda instantáneas de botellas y de recetas sugeridas.
- `messages/es.json` y `messages/en.json`; pruebas de reglas, catálogo, RLS, imágenes, UI y e2e; `docs/pairings.md`.
- Sin dependencias npm nuevas. Se usa Open Food Facts como fuente de fotos y un SVG propio como respaldo.
- Dependencia de secuencia: debe aplicarse después de `add-prep-and-temperatures` para partir del detalle y las migraciones actuales; comparte el detalle con `add-culinary-lexicon` y `add-text-recipe-covers`, así que conviene coordinarlo.
- Dato de partida: Open Food Facts cubre bien algunos vinos de Lidl y muy pocos de Mercadona; el catálogo inicial será honesto sobre esa cobertura y crecerá con referencias verificadas.
