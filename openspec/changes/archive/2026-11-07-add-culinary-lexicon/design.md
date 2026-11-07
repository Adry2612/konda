# Design

## Context

Las recetas se guardan como texto plano: descripción, ingredientes y pasos. El detalle las renderiza con `RecipeSteps` y `ScaledIngredients`; la revisión reutiliza los mismos componentes. La navegación tiene Biblioteca, Recetario, Despensa y Ajustes. No existe ningún glosario ni anotación.

La interfaz es bilingüe con locale en cookie y textos en `messages/es.json` y `messages/en.json`. Las definiciones deben estar disponibles sin clave de IA y sin depender de la red. `add-social-video-ingestion` está en curso y toca el detalle y la revisión; este cambio se integra después.

## Goals / Non-Goals

**Goals:**

- Un catálogo curado de vocabulario y técnicas, bilingüe y versionado con el código.
- Una sección `/glossary` para explorarlo y buscarlo.
- Anotaciones discretas, deterministas y retroactivas en las recetas.
- Definiciones accesibles con ratón, teclado y tacto.
- Cero llamadas a IA, cero migraciones y cero cambios en el texto guardado.

**Non-Goals:**

- Definiciones generadas o ampliadas por IA.
- Que la persona cree, edite o borre términos.
- Glosario por receta, pronunciación o traducción de recetas.
- Anotar cantidades, unidades o nombres de ingredientes que no sean términos del catálogo.

## Decisions

### 1. Catálogo en código, no en base de datos

`lib/glossary/catalog.ts` exporta un array tipado:

```ts
type GlossaryEntry = {
  id: string;
  type: "vocabulary" | "technique";
  term: { es: string; en: string };
  aliases: { es: string[]; en: string[] };
  definition: { es: string; en: string };
  category: "prep" | "cut" | "heat" | "texture" | "seasoning";
};
```

Entre 35 y 45 entradas: mise en place, juliana, brunoise, chiffonade, sofrito, rehogar, pochar, saltear, confitar, desglasar, reducir, emulsionar, ligar, montar, blanquear, escaldar, templar, atemperar, marinar, macerar, infusionar, fermentar, reposar, gratinar, napar, baño maría, punto de humo, punto de nieve, al dente, sudar, caramelizar, flambear, desespumar, colar, tamizar, fondear, refrescar.

Ventajas: revisión por PR, tipado, sin migración ni panel de administración, disponible sin red. Cambiar una definición es un despliegue, aceptable para un catálogo curado.

**Alternativas consideradas:** tabla en Postgres con panel de administración (coste alto para 40 entradas); generación por IA con caché (inconsistente y gasta cuota); archivo JSON cargado en runtime (menos tipado y otro fetch).

### 2. Coincidencia por tokens, no por regex sobre el texto crudo

El matcher (`lib/glossary/matcher.ts`) sigue estos pasos:

1. Construye un índice del catálogo una vez por locale: entradas y alias tokenizados, normalizados (minúsculas, sin acentos, sin puntuación) y ordenados por número de tokens y longitud descendente.
2. Tokeniza el texto original conservando `start`/`end` de cada palabra. Las URL y los correos se detectan primero y se excluyen del rango anotable.
3. Compara secuencias de tokens normalizados contra el índice. La primera coincidencia más larga gana; los rangos ocupados se marcan para no anidar.
4. Devuelve segmentos `{ text, entry?: GlossaryEntry }` que el componente pinta sin recomponer el texto.

Se comparan **ambos idiomas** del catálogo, no solo el activo: una receta en español debe anotarse aunque la interfaz esté en inglés. La definición que se muestra es la del locale activo. Los alias cubren flexiones habituales (`saltear`/`salteado`/`salteo`) porque un stemmer automático produciría falsos positivos.

**Alternativas consideradas:** regex con grupos opcionales de acentos (frágil y difícil de mapear al texto original); stemming global (marca palabras no culinarias); anotación en la extracción y guardado (no retroactiva y gasta IA).

### 3. Anotación inline como botón, definición en portal

`AnnotatedText` es un Client Component que recibe el texto y el locale. Cada coincidencia se pinta como `<button type="button">` en línea, con `aria-expanded`, `aria-controls` y `aria-describedby`. El texto visible no cambia de color; una pincelada de tinta carmesí bajo la palabra, dibujada con una máscara SVG de cerdas secas, borde deshilachado y el token `--color-accent`, es la señal.

El popover se renderiza con `createPortal` en `document.body`, en `position: fixed`, anclado al rectángulo del término. Así no lo recorta ningún `overflow` de tarjetas o listas. Se abre con hover (retardo de 120 ms), foco o clic; se cierra con Escape, clic fuera o al hacer scroll. Solo puede haber uno abierto.

En punteros gruesos o menos de 640 px se convierte en una hoja inferior fija con fondo, botón de cerrar y foco atrapado mientras está abierta. El contenido es el mismo: término, etiqueta «Vocabulario» o «Técnica», definición y enlace a `/glossary#<id>`.

**Alternativas consideradas:** `title` nativo (no accesible ni estilizable); popover solo CSS (se recorta y no gestiona foco); modal centrada (interrumpe la lectura). El portal resuelve el recorte y mantiene el contexto.

### 4. Página del glosario estática y filtrable en servidor

`app/(app)/glossary/page.tsx` es un Server Component. Lee `q` y `type` de `searchParams`, filtra el catálogo en memoria y renderiza:

- Cabecera editorial con titular y contador.
- Buscador (término, alias o definición, sin acentos) y filtros «Todo / Vocabulario / Técnicas».
- Lista de entradas con `id` ancla, tipo, término y definición; dos columnas en escritorio, una en móvil.
- Estado vacío con limpiar búsqueda.

No hay base de datos ni paginación. La búsqueda reutiliza el normalizador del matcher. El enlace desde el popover lleva a `#id` y el navegador resalta la entrada con `:target`.

### 5. Navegación con un quinto acceso

Se añade «Glosario» a `components/app-shell/main-nav.tsx` con un icono Phosphor distinto de los actuales (por ejemplo `Notebook`) y `match: ["/glossary"]`. En móvil se mantiene el icono con nombre `sr-only`; con cinco accesos la cabecera sigue cabiendo a 375 px porque las etiquetas se ocultan y los iconos son de 18 px.

### 6. Integración en detalle y revisión

- Descripción: `AnnotatedText` sobre el párrafo.
- Ingredientes: nombre y nota; la cantidad y la unidad no se anotan.
- Pasos: `RecipeSteps` recibe la instrucción como texto y la envuelve en `AnnotatedText`; si el modo chef muestra narración, se anota el texto visible y el original al desplegarlo.
- Mise en place (cuando exista): sus tareas también se anotan.
- Enlaces, URLs, correos y el propio popover nunca se anotan.
- La revisión usa los mismos componentes, sin tocar el borrador: abrir una definición no marca cambios ni altera el texto que se guardará.

### 7. Rendimiento y memoización

El índice se construye una vez por locale en el módulo. `AnnotatedText` memoiza el resultado por `(text, locale)` con `useMemo`. Un paso típico de 200–600 caracteres produce decenas de comparaciones; el coste es despreciable. No se anotan textos de más de 4 000 caracteres de una vez: se cortan en segmentos para no bloquear la interacción.

### 8. Vídeo de ejemplo en las técnicas

`GlossaryEntry` admite un `video` opcional con `provider: "youtube"`, `id`, título ES/EN y autor. El catálogo usa avozmechef para desglasar, emulsionar, blanquear, caramelizar, reducir y saltear, porque en esos vídeos la técnica se explica de verdad. Juliana, brunoise, chiffonade y flambear usan French Cooking Academy: avozmechef solo las menciona o las muestra en trucos rápidos sin explicarlas. Cada entrada guarda `startSeconds` y `endSeconds`, y el reproductor abre el rango exacto. No se inventan IDs ni se generan vídeos con IA.

La entrada muestra una miniatura `i.ytimg.com/vi/<id>/hqdefault.jpg` dentro de un botón con título y autor. Al activarlo se abre un diálogo en portal con `youtube-nocookie.com/embed/<id>?autoplay=1&rel=0`; el iframe solo se monta entonces, así que una página con diez vídeos no carga diez reproductores. El diálogo atrapa el foco, cierra con Escape, con el botón y con un clic fuera, bloquea el scroll del cuerpo y devuelve el foco a la miniatura. Incluye atribución y enlace a YouTube.

**Alternativas consideradas:** incrustar todos los iframes (pesado y con más cookies); enlazar solo a YouTube (pierde el contexto del glosario); usar un vídeo por técnica subido a Supabase (coste de almacenamiento y moderación).

### 9. Pruebas

- Matcher: acentos, mayúsculas, alias, multi-palabra, solapes, URL/correo, ambos idiomas, texto sin términos.
- Componente: subrayado, apertura con hover/foco/clic, Escape, clic fuera, hoja móvil, copiar texto sin marcas.
- Página: búsqueda, filtros, contador, estado vacío, anclas y vídeo de técnica.
- Navegación: quinto acceso, estado activo, teclado y 375 px.
- e2e: receta sembrada con «mise en place» y «saltear», abrir definición, ir al glosario, buscar, abrir un vídeo, cerrarlo con Escape y cambiar idioma.
- axe y revisión de foco.

## Risks / Trade-offs

- **Falsos positivos** (por ejemplo, «reducir» en sentido no culinario) → catálogo corto, alias explícitos y contexto de receta; se acepta el riesgo y se corrige retirando el alias.
- **Exceso de subrayados** → pincelada fina, solo en textos de receta y máximo una anotación por término y ocurrencia; si molesta, se podrá añadir un interruptor en un cambio posterior.
- **Popover recortado o tapado** → portal a `body`, `position: fixed`, recálculo al abrir y cierre al hacer scroll.
- **Accesibilidad de botones dentro de párrafos** → pruebas con teclado/lector y `aria-describedby`; no se usa como única vía para entender la receta, porque la definición también vive en `/glossary`.
- **Catálogo desactualizado o con duplicados** → tipos estrictos, ids únicos y prueba de duplicados en CI.
- **Choque con el cambio social** → integrar después; las anotaciones son envoltorios de texto y no alteran la reproducción ni las portadas.

## Migration Plan

Sin migraciones ni datos nuevos. El catálogo se despliega con el código; las recetas existentes se anotan al leerlas. La reversión consiste en retirar la integración de `AnnotatedText` y la ruta, sin tocar datos guardados.
