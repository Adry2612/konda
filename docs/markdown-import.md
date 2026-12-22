# Importar recetas desde markdown

La captura de Konda permite adjuntar archivos `.md` o `.markdown` dentro del modo «Desde texto». El archivo se divide en recetas independientes y cada una queda en la cola de pendientes hasta que la persona la revise.

## Formato admitido

- **Encabezados**: cada bloque que empiece por `#` o `##` es una receta. El texto anterior al primer encabezado se considera introducción y no se importa.
- **Separadores**: si el archivo no usa encabezados, cada fragmento entre líneas `---` rodeadas de líneas en blanco es una receta.
- **Frontmatter**: se admite un bloque YAML al inicio del archivo o antes de cada encabezado. Se interpretan `title` y las claves de portada (`cover`, `image`, `thumbnail`, `banner`, `hero`, `featured_image`); el resto se ignora sin romper el bloque.
- **Título**: se toma del frontmatter, después del encabezado y, por último, de la primera línea con contenido. Nunca se inventa un título.
- **Código**: los encabezados dentro de bloques de código con triple comilla no dividen el archivo.

## Límites

- Tamaño máximo del archivo: **2 MB** en UTF-8.
- Recetas máximas por archivo: **50**. Si hay más, se importan las primeras y se avisa.
- Reimportar el mismo contenido no crea duplicados en la cola: se compara una huella del título y el cuerpo normalizados. Las recetas que ya estaban se procesan igualmente, así que el botón de extraer sigue funcionando aunque el contador diga «ya estaban importadas». Si una receta ya guardada no tenía portada, la reimportación se la repara sin duplicar la receta; si estaba descartada, vuelve a la cola.

## Imágenes de portada

La portada se declara con `cover` o `image` en el frontmatter (también se aceptan variantes como `cover_image`, `image_url`, `thumbnail`, `banner`, `hero` y `featured_image`) o, si no, con la primera imagen del bloque:

```markdown
![Portada](https://ejemplo.com/tortilla.jpg)
```

Si el archivo empieza con una imagen suelta antes del primer encabezado, se usa como portada de la primera receta. Se admiten estas formas:

- imagen markdown: `![texto](url)`, con la URL entre `<>` si contiene espacios;
- etiqueta HTML: `<img src="url">`;
- imagen por referencia: `![texto][id]` con `[id]: url` definido en el bloque;
- URL públicas `https` o `http`, sin credenciales ni hosts privados;
- data URI de `image/jpeg`, `image/png`, `image/webp`, `image/avif` o `image/gif`.

Si la imagen es una ruta relativa, se resuelve contra la URL declarada en `source`, `source_url`, `url` o `canonical` del mismo bloque.

El formato se reconoce también por los primeros bytes de la imagen, así que un servidor que devuelve `application/octet-stream` o una extensión que no coincide no impide la portada. Cada imagen se limita a **2 MB**. Si no se puede descargar o decodificar, la receta se importa sin portada y el resultado avisa cuántas imágenes se omitieron. Al guardar la receta, la imagen se mueve al almacenamiento de portadas (o se copia si el almacenamiento no permite moverla) y ocupa el espacio del vídeo en el detalle.

## Flujo de pendientes

1. La persona adjunta el archivo desde la comanda de captura.
2. El archivo se divide y cada receta se encola en `/recipes/pending` con su título, archivo de origen, fecha y miniatura. La cola se consulta desde el enlace con contador de la cabecera de la biblioteca; la comanda de captura ya no muestra ese acceso.
3. Si hay clave de IA, el contenido de las recetas nuevas se procesa **igual que un texto pegado** y se abre la revisión en el acto.
4. Si la persona abandona una revisión larga, las recetas que no revisó siguen en la cola para retomarlas otro día. Al abrir una pendiente sin extraer, se vuelve a usar el mismo pipeline.
5. Sin clave de IA, la importación también encola las recetas y la interfaz explica que hace falta configurarla para extraerlas.
6. Guardar crea la receta en la biblioteca con su portada y sus consejos; descartar pide confirmación y retira la pendiente sin crear nada.

## Ejemplo completo

```markdown
---
title: Tortilla de patatas
cover: https://ejemplo.com/tortilla.jpg
---

# Tortilla de patatas

Ingredientes: patata, huevo, aceite y sal.
Pasos: pela y corta la patata, cuájala con el huevo y cuaja la tortilla.

---

# Croquetas de jamón

Ingredientes: harina, leche, jamón y mantequilla.
Pasos: prepara la bechamel, forma las croquetas y fríelas.
```
