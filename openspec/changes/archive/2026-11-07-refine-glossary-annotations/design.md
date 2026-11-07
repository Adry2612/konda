# Design

## Context

El matcher actual tokeniza por letras y números y compara secuencias de tokens, pero no comprueba qué carácter hay antes o después de la coincidencia. Por eso «Coca-Cola» produce los tokens `coca` y `cola`, y `cola` coincide con el alias de `colar`. El catálogo tiene 37 entradas y versión `2026-11-06.1`; `colar` declara los alias `colado`, `cola`, `coladura` y `colada`. No existen `mirepoix` ni otros cortes clásicos. Las pruebas cubren alias, solapes, URLs y correos, pero no marcas ni compuestos.

## Goals / Non-Goals

**Goals:**

- Eliminar el falso positivo de «Coca-Cola» y «Coca Cola».
- Evitar anotaciones dentro de compuestos unidos por guion, apóstrofo o guion bajo.
- Retirar alias ambiguos y dejar una regla clara para futuros alias.
- Añadir `mirepoix`, `macedonia`, `batonnet`, `tourné` y `paysanne`.
- Mantener la anotación determinista, sin IA y sin cambios en la interfaz.

**Non-Goals:**

- Coincidencia difusa o corrección automática de erratas.
- Edición del catálogo por la persona.
- Cambios en el glosario visual, en los vídeos o en la API de extracción.
- Añadir un diccionario externo o una dependencia nueva.

## Decisions

### 1. Límites de palabra antes y después de la coincidencia

`annotateText` comprobará el carácter inmediatamente anterior al inicio y el inmediatamente posterior al final. La coincidencia se rechaza si el carácter es una letra, un número, un guion, un apóstrofo o un guion bajo. La puntuación normal (coma, punto, punto y coma, paréntesis, espacio) no bloquea.

Esto resuelve «Coca-Cola» sin tocar el catálogo: el token `cola` empieza después de un guion y se descarta. También protege compuestos como `coca_cola`, `cola-de-caballo` y palabras pegadas a números.

**Alternativas consideradas:** tokenizar el guion como parte de la palabra (rompe la coincidencia de términos con guion y complica los índices); expresiones regulares con límites `\b` (no cubren bien Unicode ni los acentos). La comprobación de caracteres es explícita y fácil de probar.

### 2. Lista explícita de marcas y nombres propios protegidos

El catálogo expondrá una lista pequeña de frases protegidas, normalizadas igual que el resto del texto. El matcher calculará sus rangos y los tratará como las URLs y los correos: ningún token dentro de esos rangos se anota.

La lista inicial incluye `coca-cola` y `coca cola`. No se intenta adivinar marcas por mayúsculas ni por forma: una marca nueva se añade a mano cuando se detecte. Esto evita falsos negativos masivos por heurísticas y mantiene el comportamiento determinista.

**Alternativas consideradas:** bloquear cualquier palabra que empiece por mayúscula (rompe nombres de recetas y ingredientes); eliminar todos los alias de una sola letra o palabras comunes (reduce la cobertura); usar IA para desambiguar (rompe la promesa de coste cero y determinismo).

### 3. Retirar `cola` de los alias de `colar`

`cola` es un sustantivo común (cola de pescado, cola de caballo, pegamento) y una marca (Coca-Cola). La forma imperativa «cola el caldo» es mucho menos frecuente que el sustantivo. Se retira el alias y se conservan `colado`, `colada`, `coladura` y las formas verbales inequívocas `cuela` y `cuelan`.

La lista de protección de marcas es la segunda barrera para «Coca Cola» con espacio; la retirada del alias resuelve también los usos comunes como sustantivo.

**Alternativas consideradas:** mantener `cola` y confiar solo en la lista de marcas (no cubre «la cola del pescado»); reglas de contexto por palabras vecinas (frágiles y difíciles de explicar). Retirar el alias es la opción más simple y predecible.

### 4. Ampliar el catálogo con cinco términos clásicos

Se añaden:

- `mirepoix` (vocabulario, preparación): cebolla, zanahoria y apio en dados; alias `mirapoix` para la falta ortográfica habitual.
- `macedonia` (técnica, corte): dados de aproximadamente 1 cm; alias `macedoine`.
- `batonnet` (técnica, corte): bastones de 6 mm × 6 mm × 5–6 cm; alias `batonete`.
- `tourné` (técnica, corte): barriles de siete caras; alias `tourne`, `torneado`.
- `paysanne` (técnica, corte): láminas finas de 1 mm; alias `paisana`.

El catálogo pasa de 37 a 42 entradas, dentro del rango 35–45 que ya valida la prueba. La versión sube a `2026-11-07.1`. Las entradas nuevas no llevan vídeo: el vídeo es opcional en las técnicas y no se inventan IDs.

**Alternativas consideradas:** añadir solo `mirepoix` (deja fuera cortes que aparecen en las mismas recetas); añadir decenas de términos sin revisión (aumenta el riesgo de falsos positivos). Cinco entradas relacionadas mantienen el catálogo coherente y acotado.

### 5. Pruebas de regresión

- Matcher: «Coca-Cola» y «Coca Cola» sin anotación; `coca_cola` y `cola-de-caballo` sin anotación; `colar,` y `colado`/`colada` con anotación; `mirepoix` y `mirapoix` anotados; los cuatro cortes nuevos anotados; URLs y correos siguen protegidos.
- Catálogo: ids únicos, 42 entradas, definiciones ES/EN, `mirapoix` como alias, versión nueva y ninguna entrada nueva con vídeo.
- No se añaden dependencias ni migraciones.

## Risks / Trade-offs

- **Se pierde la anotación de «cola» como imperativo de «colar»** → aceptado: el sustantivo y la marca son mucho más frecuentes; «colar», «colado», «colada», «cuela» y «cuelan» siguen cubiertos.
- **La regla de límites puede descartar un término legítimo pegado a un guion** → es un caso raro; las pruebas cubren la puntuación normal y los compuestos.
- **La lista de marcas requiere mantenimiento** → se mantiene pequeña, explícita y documentada; una marca no listada sigue protegida si está unida por guion.
- **`mirapoix` como alias puede normalizar una falta ortográfica** → se usa solo para reconocerla; la definición y el término mostrado siguen siendo `mirepoix`.
- **Cambiar la versión del catálogo no invalida recetas** → la anotación es de lectura; no hay datos persistidos que migrar.

## Migration Plan

Sin migraciones de datos. El catálogo y el matcher se despliegan con el código; las recetas guardadas se anotan de nuevo al leerlas. La reversión consiste en restaurar los alias y la versión anteriores y retirar la lista de protección; no hay estado persistido que deshacer.
