# Maridajes

Konda separa dos decisiones que suelen mezclarse: entender el plato y elegir la bebida. La IA solo describe el plato; un motor determinista elige estilos, acompañamientos y postres con reglas explicables. El mismo perfil y la misma versión del catálogo producen siempre la misma recomendación.

## Perfil del plato

El perfil se infiere una vez por receta y se guarda con la recomendación. Todos los campos gustativos van de 0 a 5:

| Campo | Qué mide |
| --- | --- |
| `weight` | Ligereza (0) a contundencia (5). |
| `fat` | Grasa o fritura percibida. |
| `acidity` | Acidez del plato, no de la bebida. |
| `sweetness` | Dulzor del plato. |
| `spice` | Picante. |
| `umami` | Profundidad de sabor. |
| `smoke` | Ahumado. |
| `salt` | Salinidad. |
| `sauce` | Presencia de salsa o jugo relevante. |
| `protein` | `fish`, `meat`, `poultry`, `vegetable`, `legume`, `egg` o `none`. |
| `course` | `starter`, `main` o `dessert`. |
| `temperature` | `hot`, `cold` o `room`. |
| `cuisine` | Cocina regional o `null`. |

Si un campo no se puede inferir, se usa 2 (neutro). El perfil se muestra en el bloque «Para acompañar» para que la recomendación sea comprensible.

## Reglas del motor

Cada estilo declara rasgos de 0 a 5: cuerpo, acidez, tanino, dulzor, burbujas, alcohol percibido e intensidad aromática. El motor parte de una base y suma o resta por reglas explícitas:

- Peso del plato frente al cuerpo de la bebida.
- Grasa y fritura: acidez y burbujas; el tanino alto resta en fritos ligeros.
- Carne roja: tanino y cuerpo; pescado: el tanino alto resta.
- Aves y cerdo: cuerpo medio y acidez moderada.
- Verduras y legumbres: acidez y versatilidad.
- Picante: alcohol bajo, un punto de dulzor y cerveza; el tanino y el alcohol altos restan.
- Postre: la bebida debe igualar o superar el dulzor; un seco resta.
- Ahumado: aromas tostados y cuerpo.
- Umami: crianza, cuerpo y aroma.
- Salinidad: burbujas y acidez.
- Salsa: cuerpo y estructura.
- Entrante, principal y postre ajustan ligereza o estructura.
- Bonus pequeño por cocina regional coherente.

Cada punto lleva un código de motivo (`weight_match`, `fat_acidity`, `spice_low_alcohol`…) que la interfaz convierte en un párrafo explicativo, no en una lista de puntos. El precio no entra en la fórmula: cambiar de tramo cambia las botellas, nunca los estilos recomendados.

Si ningún estilo supera el umbral de 0,55, la respuesta se marca como encaje moderado y no se fuerza un maridaje. La opción sin alcohol se mantiene.

El motor acepta un perfil o una lista de perfiles y un orden de menú opcional. Con varios platos devuelve una recomendación por plato; las reglas de progresión de un menú completo quedan para un cambio posterior.

## Acompañamientos y postres

No se usan platos inventados ni una lista genérica: Konda lee las recetas de la biblioteca de la persona y puntúa las que pueden funcionar como acompañamiento o postre.

- **Acompañamientos**: ensaladas, salsas, verduras, legumbres, aperitivos y recetas cuyo título o etiquetas indiquen guarnición, pan, arroz, patata, queso o aceitunas.
- **Postres**: recetas de categoría `desserts`, con etiqueta `sweet` o con títulos de tarta, helado, fruta, chocolate, flan, brownie, etc.
- La receta principal se excluye de sus propias sugerencias.
- Se puntúan con metadatos (categoría, título, etiquetas, ingrediente principal, tiempos) y reglas de frescura, riqueza, picante, salsa y momento del menú.
- Si ninguna receta supera el umbral, la pestaña queda vacía con una explicación. **No se fuerza una sugerencia.**
- Cada sugerencia enlaza a la receta original y explica por qué encaja.

El catálogo de `lib/pairings/catalog.ts` sigue conteniendo una lista de acompañamientos de referencia para pruebas y documentación, pero las recomendaciones visibles salen siempre de las recetas de la persona.

## Catálogo de bebidas

El catálogo vive en `lib/pairings/catalog.ts` y tiene versión (`2026-11-06.3`). Estado actual:

- **30 estilos**: tintos, blancos, rosados, espumosos, dulces, generosos, cervezas, sidras, vermut, tinto de verano, sangría y bebidas sin alcohol.
- **86 botellas** repartidas en las seis bandas, con referencias premium en vino tranquilo, cava, champán, cerveza y vermut.

Cada botella declara identificador, estilo, nombre, bodega, región, uva, EAN válido, banda de precio, sensibilidad a la añada, tiendas verificadas, `verifiedAt` y `reviewedAt`.

### Tramos

| Banda | Etiqueta |
| --- | --- |
| `under5` | Hasta 5 € |
| `5to10` | 5–10 € |
| `10to25` | 10–25 € |
| `25to50` | 25–50 € |
| `50to100` | 50–100 € |
| `over100` | Más de 100 € |

El tramo es una banda orientativa, no un precio exacto. No hay stock ni precios en tiempo real. En la interfaz solo se muestran los tramos que tienen alguna botella disponible con el filtro activo; un tramo vacío no aparece.

### Cobertura real

Revisión: **6 de noviembre de 2026**.

- 81 de las 86 botellas tienen foto verificada en Open Food Facts. Las cinco sin foto (Malleolus, William Fèvre, Naudin Varrault, Sancerre Elegance y Sancerre Les Champs Clos) existen y usan la ilustración de respaldo.
- Mercadona aparece solo en referencias de marca propia o marcas verificadas (Hacendado, Cabré & Sabaté, Maronti, Polian, Casón Histórico, Mercadona).
- Lidl aparece solo en dos referencias verificadas (vino tinto de Lidl y kombucha Solevita).
- La cobertura de supermercado es parcial. No se inventan precios, tiendas ni disponibilidad.

### Verificación de EAN

```bash
node scripts/verify-pairing-bottles.mjs
node scripts/verify-pairing-bottles.mjs --limit 10
```

El script consulta Open Food Facts por cada EAN y muestra si existe, su nombre, marca y si tiene foto. No modifica el catálogo: la curación de precios y tiendas es humana. Un EAN ausente no debe marcarse como verificado ni anunciar una tienda.

### Añadir botellas

1. Añade la botella a `lib/pairings/catalog.ts` con un `styleId` existente y un EAN válido.
2. Asigna una banda de precio orientativa y `reviewedAt`.
3. Ejecuta el script de verificación. Si el EAN existe, pon `verifiedAt`; si además la tienda está confirmada, añade `retailers` con `verifiedAt` y `source`.
4. No añadas una tienda sin verificación: la prueba del catálogo lo impide.
5. Ejecuta `npm run test` para validar ids, EAN, bandas y que cada estilo tenga botellas.

## Generación automática

- Al abrir una receta sin recomendaciones, el bloque genera automáticamente si hay clave de IA. No hay botón de «Generar».
- Mientras carga se muestra un **skeleton** con la estructura del bloque, sin mover el resto de la receta.
- Sin clave, el bloque explica cómo configurarla y no llama al proveedor.
- Si falla, muestra un error accionable con «Reintentar».
- «Regenerar» sigue disponible para volver a calcular con la misma receta.
- La generación se repite al cambiar de idioma porque el resultado se guarda por receta e idioma.

## Presentación

El bloque se coloca después de los pasos y los macros, antes de la fuente:

- Cabecera editorial «Para acompañar» y fecha de generación.
- Chips del perfil del plato.
- Pestañas **Bebidas**, **Acompañamientos** y **Postres**.
- En bebidas: filtro de tienda, interruptor «Ocultar alcohol», píldoras de presupuesto solo con tramos disponibles y tarjetas de estilo con un párrafo detallado de motivos.
- Cada estilo muestra como máximo **dos botellas**: la más asequible y la más alta disponible, o dos del tramo elegido. Así se ve el rango de precio sin alargar la página.
- Las tarjetas de botella usan container queries: en una tarjeta de estilo estrecha se apilan en una columna y en la destacada o en pantallas anchas pasan a dos. Las insignias de tienda y añada nunca se salen de su tarjeta.
- Una sección **Sin alcohol** mantiene siempre una cerveza 0,0, un refresco y otra alternativa (sidra o kombucha) además de la mejor opción sin alcohol del perfil.
- La primera recomendación ocupa el ancho completo y las secundarias se reparten en dos columnas.
- Cada botella muestra foto o ilustración, banda de precio, tienda verificada y atribución.
- Aviso de consumo responsable y nota de precio orientativo.
- En acompañamientos y postres, tarjetas de recetas propias con enlace a la receta.
- En móvil, una columna; en escritorio, dos para las tarjetas. Los textos largos, bodegas y títulos de receta rompen línea para no desbordar desde 320 px.

## Persistencia y API

- `POST /api/ai/pairings` exige sesión, clave en `x-ai-key` y límite por usuario.
- Carga la receta y las recetas candidatas con RLS, infiere el perfil, ejecuta el motor y guarda el resultado en `recipe_pairings`.
- La tabla guarda perfil, versión del perfil, recomendación completa, versión del catálogo, idioma y fecha.
- La recomendación incluye una instantánea mínima de cada botella (nombre, bodega, banda, EAN, tiendas) y de cada receta sugerida (id, título, categoría, tipo de comida) para que una receta antigua siga mostrándose aunque cambie el catálogo.
- Regenerar sustituye la fila de esa receta e idioma.

## Imágenes

`GET /api/pairings/bottle-image?ean=…` valida el EAN, consulta Open Food Facts con un tiempo máximo de 8 s y caché de 24 h, y redirige solo a imágenes de `openfoodfacts.org`. Si no hay foto, el cliente muestra `BottleIllustration`; si la imagen falla al cargar, también. Nunca queda un hueco roto ni se acepta una URL arbitraria.
