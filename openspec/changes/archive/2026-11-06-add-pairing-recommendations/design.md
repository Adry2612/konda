# Design

## Context

El detalle ya muestra portada, estadísticas, ingredientes, utensilios, pasos con temperaturas, mise en place, macros y fuente. La receta guarda `cookingMethod`, `category`, `mainIngredient`, `mealType`, ingredientes y pasos, suficientes para inferir un perfil gustativo. La IA funciona con la clave del usuario y un adaptador de proveedores; las server routes de IA ya validan sesión, cabeceras y límites.

No existe ningún concepto de maridaje, catálogo de bebidas ni precios. Open Food Facts responde por código de barras y devuelve foto, marca y nombre; su cobertura de Mercadona es muy baja y la de Lidl es parcial y mayoritariamente extranjera. Las fotos de botellas premium escasean. `add-prep-and-temperatures` está en curso y añade la migración `20261105250000`; este cambio debe partir de ella.

## Goals / Non-Goals

**Goals:**

- Recomendaciones explicables y repetibles, no una elección libre de la IA.
- Estilos con uva/denominación y botellas reales para varios presupuestos.
- Opción sin alcohol siempre disponible y acompañamientos de comida.
- Fotos reales cuando existan y respaldo visual propio cuando no.
- Persistencia por receta e idioma y regeneración bajo demanda.
- Un motor que ya acepte varios platos para el futuro menú.

**Non-Goals:**

- Precios o stock en tiempo real, enlaces de compra o afiliación.
- Catálogo completo de supermercados o de todas las bodegas.
- Recomendaciones personalizadas por historial, gustos o salud.
- Interfaz de menús (entrantes, principales, postres) en este cambio.
- Generar botellas, precios o disponibilidad con IA.

## Decisions

### 1. Dos fases: perfil con IA, selección con reglas

La IA no elige la bebida. Solo convierte la receta en un perfil estructurado de 0 a 5:

```ts
type DishProfile = {
  weight: number;        // ligero → contundente
  fat: number;
  acidity: number;       // del plato, no del vino
  sweetness: number;
  spice: number;
  umami: number;
  smoke: number;
  salt: number;
  sauce: boolean;
  protein: "fish" | "meat" | "poultry" | "vegetable" | "legume" | "egg" | "none";
  course: "starter" | "main" | "dessert";
  temperature: "hot" | "cold" | "room";
  cuisine: string | null;
};
```

El motor de reglas puntúa estilos y acompañamientos. Así el resultado es determinista, auditable y no gasta tokens en cada apertura.

**Alternativas consideradas:** que la IA devuelva bebidas y motivos (no determinista, inventa bodegas y precios); un formulario manual de perfil (fricción); un modelo de embeddings (opaco y sin motivos).

### 2. Perfil inferido con anclas de la receta

El prompt recibe título, descripción, ingredientes, pasos, método de cocinado, categoría, ingrediente principal y tipo de comida. Debe devolver solo el perfil, con una justificación breve por campo dudoso. Las anclas evitan que invente:

- `cookingMethod` y `category` fijan parte del peso y del momento.
- `mainIngredient` y los ingredientes ajustan proteína, grasa y umami.
- La salsa, el picante y el dulzor se leen de los pasos y la descripción.

Si un campo no se puede inferir, se usa un valor neutro (2) y se marca como estimado; nunca se cambia el perfil para forzar un estilo. El perfil se guarda y se muestra con etiquetas legibles.

### 3. Motor de reglas con motivos

Cada estilo del catálogo declara rasgos de 0 a 5:

```ts
type StyleTraits = {
  body: number;
  acidity: number;
  tannin: number;
  sweetness: number;
  bubbles: number;
  alcohol: number;   // percepción, no graduación exacta
  aroma: number;     // intensidad aromática
};
```

Reglas principales (cada una aporta o resta y genera un motivo):

- Peso del plato ↔ cuerpo de la bebida: cerca suma; muy lejos resta.
- Grasa y fritura → acidez y burbujas suman; el tanino alto resta en fritos ligeros.
- Carne roja → tanino y cuerpo suman; pescado → tanino alto resta.
- Aves y cerdo → cuerpo medio, acidez moderada.
- Verduras y legumbres → versatilidad, acidez y aromas herbáceos.
- Picante → alcohol bajo y un punto de dulzor suman; tanino alto resta.
- Dulzor del postre → la bebida debe igualar o superar el dulzor; un seco resta.
- Ahumado → aromas tostados/ahumados y cuerpo.
- Umami → vinos con crianza, cervezas tostadas o sidras con cuerpo.
- Salinidad → burbujas y acidez.
- Salsa → cuerpo y estructura según la salsa.
- Aperitivo/entrante → ligereza y acidez; principal → estructura; postre → dulzor.
- Bonus pequeño por cocina regional coherente (mediterránea ↔ vinos mediterráneos, etc.).

Cada estilo recibe una puntuación normalizada y una lista de `{ rule, direction, weight }`; la interfaz traduce los códigos y los convierte en un párrafo detallado, no en una lista de puntos. Se ordenan por puntuación y desempata el `id` para que dos ejecuciones den el mismo orden. Se muestran hasta tres estilos. El precio no entra en la fórmula.

Si el mejor estilo queda por debajo del umbral (0,55), se devuelve como «encaje moderado» con la explicación, o solo agua/sin alcohol y acompañamientos si tampoco llega a ese mínimo. Nunca se presenta un mal maridaje como seguro.

**Alternativas consideradas:** una tabla de maridajes por plato (poco flexible); IA para puntuar (opaca); un modelo de reglas difusas (difícil de explicar). Las reglas lineales con motivos son suficientes y testeables.

### 4. Catálogo curado, no generado

`lib/pairings/catalog.ts` contiene:

- **Estilos**: vino tinto, blanco, rosado, espumoso, dulce, generoso; cerveza, sidra, cóctel clásico y sin alcohol. Cada uno con nombre ES/EN, uvas, denominaciones de referencia, rasgos, temperatura de servicio y copa.
- **Botellas**: `id`, `styleId`, nombre, bodega, región, uva, `ean`, `priceBand`, `vintageSensitive`, `retailers` verificados y `reviewedAt`. El catálogo incluye referencias premium en los tramos altos para vino tranquilo, cava, champán, cerveza y vermut.
- **Acompañamientos y postres**: no se sirven de una lista genérica. El motor recibe las recetas de la biblioteca de la persona, las clasifica como acompañamiento o postre y las puntúa con sus metadatos (categoría, título, etiquetas, ingrediente principal y tiempos). Si ninguna supera el umbral, la pestaña queda vacía y no se fuerza una sugerencia. El catálogo conserva una lista de referencia solo para pruebas y documentación.

Seis tramos: `under5`, `5to10`, `10to25`, `25to50`, `50to100`, `over100`. El tramo es una banda, no un precio exacto; se muestra «hasta 5 €», «5–10 €», etc., y «desde ~» en vinos sensibles a la añada. En la interfaz solo se muestran los tramos que tienen alguna botella con el filtro activo; un tramo vacío no aparece.

Las tiendas solo se muestran si la botella tiene `retailers` con `verifiedAt` y `source`. Un script de desarrollo verifica el EAN contra Open Food Facts (existencia, nombre, imagen) y genera un informe; la curación de precios y tiendas es humana. No se inventan precios ni disponibilidad.

Estado real de partida: Open Food Facts devuelve 41 vinos de Lidl (39 con foto, mayoría no españoles) y muy pocos de Mercadona. El catálogo inicial incluirá solo lo verificable y crecerá con una lista que aporte la persona. La cobertura se declara en `docs/pairings.md`.

**Alternativas consideradas:** base de datos administrable (más coste para 60 referencias); scraping de Mercadona/Lidl (condiciones de uso y fragilidad); precios de una API comercial (coste y acuerdo). Se descartan.

### 5. Persistencia por receta e idioma

Tabla `recipe_pairings`:

```sql
id uuid primary key,
recipe_id uuid not null references recipes(id) on delete cascade,
user_id uuid not null references auth.users(id) on delete cascade,
profile jsonb not null,
profile_version integer not null,
recommendations jsonb not null,
catalog_version text not null,
locale text not null check (locale in ('es','en')),
generated_at timestamptz not null default now(),
unique (recipe_id, locale)
```

RLS por `user_id = auth.uid()`, con políticas de select/insert/update/delete. Las recomendaciones guardan ids y una **instantánea mínima** de cada botella (nombre, bodega, banda, EAN, tipo) y de cada receta sugerida (id, título, categoría y tipo de comida) para que una receta antigua no se rompa si cambia el catálogo o la biblioteca; también guardan `catalogVersion`. Al regenerar se reemplaza la fila de ese idioma.

**Alternativas consideradas:** `recipes.pairings jsonb` (sin versión ni idioma y contamina la receta); tabla por botella (sobreingeniería); no persistir (coste y espera en cada apertura).

### 6. IA y server route

Se añade `inferPairingProfile(input, apiKey)` al contrato `AiProvider`; Gemini usa `requestStructured` con un esquema Zod y la cadena de modelos existente. La ruta `POST /api/ai/pairings`:

1. Exige sesión y clave en cabecera.
2. Valida `recipeId` y `locale`.
3. Carga la receta con RLS.
4. Aplica el límite de peticiones de IA.
5. Llama a `inferPairingProfile`.
6. Ejecuta el motor y persiste.
7. Devuelve el bloque completo o un código de error accionable.

La imagen de botella va por `GET /api/pairings/bottle-image?ean=…`: valida el EAN, consulta Open Food Facts con tiempo límite y caché de 24 h, y responde con la imagen o un 404 que el cliente sustituye por la ilustración. No se aceptan URLs arbitrarias.

### 7. Imágenes y respaldo

- Foto: Open Food Facts por EAN (`image_front_url`), con atribución a Open Food Facts y enlace al producto.
- Respaldo: `BottleIllustration` con seis variantes (tinto, blanco, rosado, espumoso, cerveza/sidra y sin alcohol), línea fina y un detalle en `accent-ink`.
- Nunca se deja un `img` roto: `onError` cambia a la ilustración.
- La foto no se guarda en Supabase; se sirve con caché. Si una botella no tiene EAN verificado, se usa la ilustración y no se muestra atribución de foto.

### 8. Presentación

El bloque se coloca **después de los pasos y los macros**, antes de la fuente:

- Cabecera editorial «Para acompañar» + fecha de generación.
- Chips de perfil («Graso», «Salsa», «Intensidad media»), con un enlace a cómo se calcula.
- Pestañas **Bebidas**, **Acompañamientos** y **Postres** (botones con `aria-pressed`, no un tablist complejo).
- Presupuesto: píldoras solo con los tramos que tienen botellas; al elegir una se filtran las tarjetas. Un tramo vacío no aparece.
- Cada estilo muestra como máximo dos botellas: la más asequible y la más alta disponible, o dos del tramo elegido. Así se ve el rango de precio sin alargar la página.
- Sección **Sin alcohol** con cerveza 0,0, refresco y otra alternativa, además de la mejor opción sin alcohol del perfil.
- Filtro de tienda (Mercadona, Lidl, cualquiera), solo con tiendas presentes.
- Interruptor «Ocultar alcohol»; la opción sin alcohol se mantiene siempre.
- Tarjeta de estilo con uva/denominación y un párrafo detallado de motivos; debajo, botellas con foto/ilustración, banda de precio, tienda verificada y atribución.
- La primera recomendación ocupa el ancho completo; las secundarias se reparten en dos columnas.
- Acompañamientos y postres como tarjetas de recetas propias con enlace a la receta; si no encaja ninguna, se explica sin forzar.
- Aviso de consumo responsable y precio orientativo.
- Estados: sin clave, cargando con skeleton, error, regenerar. La generación inicial es automática: no hay botón «Generar».
- En móvil, una columna; en escritorio, dos para las tarjetas pero el texto a ancho de lectura. Sin desbordamiento horizontal desde 320 px: textos largos, bodegas y títulos de receta rompen línea.

### 9. Motor preparado para menús

La función pública del motor recibe `profiles: DishProfile[]`, un contexto de orden (`starter` → `main` → `dessert`) y las recetas candidatas de la biblioteca. Con un solo perfil se comporta como ahora. Con varios añadirá reglas de progresión (no repetir uva, subir intensidad, terminar más dulce) en un cambio posterior. La ruta y la tabla actuales guardan un perfil; no se diseña todavía la UI de menús.

### 10. Curación y verificación

- Semilla inicial: ~30 estilos y ~60 botellas repartidas por tramos, priorizando vinos españoles y referencias de supermercado verificables.
- `scripts/verify-pairing-bottles.ts` recorre los EAN y comprueba existencia, nombre e imagen en Open Food Facts; el informe se revisa a mano.
- Una prueba unitaria impide que una botella declare una tienda sin `verifiedAt`.
- `docs/pairings.md` explica las reglas, los tramos, la cobertura real y cómo añadir botellas.
- La persona podrá aportar una lista de vinos de Mercadona/Lidl; se verifican y se añaden.

## Risks / Trade-offs

- **Perfil mal inferido** → visible, editable solo regenerando en este cambio y con valores neutros; el motor no recibe texto libre.
- **Precios y disponibilidad cambian** → bandas, fecha de revisión, aviso y ninguna promesa de stock.
- **Cobertura de Mercadona/Lidl limitada** → se muestra solo lo verificado; se documenta y se amplía con aportaciones.
- **Fotos premium escasas** → ilustración de respaldo por tipo; nunca se oculta una opción por falta de foto.
- **Open Food Facts falla o tarda** → proxy con timeout, caché y respaldo local.
- **Reglas percibidas como rígidas** → motivos visibles y umbral de encaje; se podrá ajustar el catálogo de rasgos sin tocar la UI.
- **Coste de IA** → una llamada por receta e idioma, solo bajo demanda; el resto es local.
- **Alcohol** → opción sin alcohol siempre, filtro para ocultarlo y aviso de consumo responsable.
- **Choque con otros cambios del detalle** → aplicar después de `add-prep-and-temperatures` y coordinar con `add-culinary-lexicon` y `add-text-recipe-covers`.

## Migration Plan

1. Crear `recipe_pairings` con RLS y sincronizar `hosted-setup.sql`.
2. Añadir el catálogo y el motor con pruebas; no requiere datos existentes.
3. Añadir la operación de perfil al proveedor y la ruta; desplegar después del esquema.
4. Integrar el bloque en el detalle; las recetas sin recomendaciones muestran la acción de generarlas.
5. Reversión: el bloque puede ocultarse y la tabla quedar sin uso; no se modifican recetas ni se pierden datos.
