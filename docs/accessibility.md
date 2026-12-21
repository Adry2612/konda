# Accesibilidad

Revisión de las vistas principales del cambio `build-konda-mvp`, ampliada con la pantalla de progreso de la captura del cambio `improve-video-capture`.

## Alcance revisado

- Acceso por enlace mágico (`/login`).
- Armazón autenticado: cabecera, navegación, conmutador de idioma y cierre de sesión.
- Inicio (`/`) con el plan semanal, recetario (`/recetario`), detalle de receta, despensa (`/pantry`) y Service Mode (`/recipes/[id]/cook`).

## Comprobaciones

| Comprobación | Resultado | Evidencia |
| --- | --- | --- |
| Contraste AA de todos los pares texto/superficie | Cumple | `tests/unit/contrast.test.ts` (todos los pares del tema) |
| Auditoría automática axe (WCAG 2.0 A/AA) | 0 violaciones graves o críticas | `tests/e2e/accessibility.spec.ts` |
| Enlace de salto al contenido | Cumple | `tests/e2e/keyboard.spec.ts` |
| Foco visible en elementos interactivos | Cumple | `:focus-visible` global con anillo de 2 px |
| Navegación completa con Tab y activación con Intro | Cumple | `tests/e2e/keyboard.spec.ts` |
| Estado activo anunciado | Cumple | `aria-current="page"` en la navegación |
| Idioma del documento | Cumple | `<html lang>` toma el locale activo |
| Conmutador de idioma anunciado | Cumple | `role="group"`, `aria-label`, `aria-pressed` |
| Botones de icono con nombre accesible | Cumple | Cierre de sesión con `aria-label` y `title` |
| Iconos decorativos ocultos | Cumple | `aria-hidden="true"` |
| Encabezados jerárquicos y un solo `main` | Cumple | Corregido el `main` anidado; acceso con `main` propio |
| Sin desbordamiento horizontal a 375 px | Cumple | `tests/e2e/shell.spec.ts` |
| Movimiento reducido respetado | Cumple | `tests/unit/components/reveal.test.tsx` y `useReducedMotion` |
| Diálogo de salida del Service Mode | Cumple | `role="dialog"`, `aria-modal`, título asociado |
| Progreso de captura anunciado | Cumple | `aria-live="polite"` en la etapa y `role="progressbar"` con `aria-valuetext` |
| Progreso no declara el final antes de tiempo | Cumple | `tests/unit/components/extraction-progress.test.tsx` (valor < 100 hasta el resultado) |
| Escenas de progreso con movimiento reducido | Cumple | `tests/unit/components/extraction-progress.test.tsx` (escena estática, barra y texto activos) |
| Escenas decorativas ocultas a lectores | Cumple | SVG con `aria-hidden="true"`; el texto de la etapa es el que se anuncia |
| Progreso por partes en vídeos largos | Cumple | La etapa y «Parte N de M» usan `aria-live="polite"`; la barra ajusta su valor dentro de la etapa |
| Posición en la cola de recetas | Cumple | «Receta N de M» se anuncia con `aria-live="polite"` al avanzar |
| Avisos de procesamiento parcial o truncado | Cumple | Bloque `role="status"` sobre la revisión, sin bloquear el guardado |
| Resumen final de la revisión | Cumple | Encabezado propio y texto con guardadas y descartadas; enlaces con nombre accesible |

## Navegación

- La navegación principal ofrece cinco accesos: Inicio, Recetario, Despensa, Glosario y Ajustes. Inicio sustituye a la antigua «Biblioteca» y se marca como activo en `/` y en la captura de una receta nueva.
- El estado activo se anuncia con `aria-current="page"` y los enlaces conservan su nombre accesible en móvil mediante texto `sr-only`.

## Marca e iconos

- El sello del acceso (`/login`) es una imagen con `alt="Konda"`, de 64 px y sin texto duplicado para lectores de pantalla.
- Los iconos de aplicación y pestaña (`app/icon.png`, `app/apple-icon.png` y `app/favicon.ico`) usan el mismo sello rojo, de modo que la marca no cambia entre producto, pestaña y acceso.
- El sello decorativo de las tarjetas (`BrandSeal`) sigue oculto a tecnologías de asistencia y no compite con el nombre accesible del acceso.

## Hallazgos y correcciones

- El armazón y la página de contenido renderizaban dos `main` anidados. Se eliminó el de la página.
- El acento `#E63946` no alcanzaba 4.5:1 como texto sobre superficies oscuras (3.8–4.5:1). Se añadió `--color-accent-ink` (`#F58A93`) para texto y se reservó el carmesí para fondos, bordes y estados. Axe detectó el problema y la corrección se verificó con la misma auditoría.
- El acceso no tenía `main`; se añadió para que axe y los lectores encuentren el landmark principal.
- Los enlaces de navegación en móvil conservan su nombre accesible mediante texto `sr-only`.
- El botón de cierre de sesión es solo icono: se añadieron `aria-label` y `title`.
- Las pruebas de extremo a extremo esperan a la hidratación (`html[data-hydrated]`) antes de interactuar.
- Los controles de formulario tienen etiqueta asociada; los errores usan `role="alert"` y los estados dinámicos `aria-live`.

## Vídeo y miniaturas

- YouTube usa un `iframe` con `title` que nombra la receta, `loading="lazy"` y `referrerPolicy="strict-origin-when-cross-origin"`; se anuncia como una región más del documento y usa `youtube-nocookie.com`.
- TikTok e Instagram usan un reproductor nativo con controles superpuestos: play/pausa central, progreso, tiempo, silencio, velocidad de reproducción, pantalla completa y enlace externo. El `<video>` lleva `playsInline`, `preload="metadata"`, un nombre accesible que nombra la receta y la miniatura como póster. Si el archivo no se puede resolver o cargar, se muestra un mensaje y el enlace externo a la publicación.
- Los controles se ocultan mientras el vídeo se reproduce y aparecen al pasar el ratón, al enfocar el reproductor con el teclado o al pausar. Así el vídeo no queda tapado; en táctil, tocar el vídeo pausa y muestra los controles.
- Los controles son botones nativos con `aria-label` y objetivos táctiles de 44 px; la barra de progreso es un `input[type=range]` con `aria-valuetext` y una zona táctil ampliada. El reproductor se puede usar con teclado: espacio/enter para play/pausa, flechas para avanzar o retroceder, `M` para silencio y `F` para pantalla completa.
- El menú de ajustes permite cambiar la velocidad (0,5×, 1×, 1,5× y 2×) y se anuncia con `aria-expanded`.
- El contenedor del reproductor recibe el foco y mantiene un anillo visible de 2 px. Las transiciones se desactivan con `prefers-reduced-motion`.
- Los Shorts, los vídeos de TikTok y los reels de Instagram usan el mismo contenedor 9:16 y los vídeos horizontales 16:9; ninguno desborda a 375 px.
- Si la URL guardada no permite derivar un identificador de vídeo, la pantalla no pinta un reproductor roto y deja el enlace externo a la publicación original.
- La miniatura de la tarjeta usa la portada guardada de la receta (incluida la miniatura descargada de TikTok o Instagram) o, en YouTube, la imagen de alta resolución con respaldo en cascada (`maxres → sddefault → hqdefault → mqdefault`). Lleva un `alt` que nombra la receta (`Portada de {title}`) y, si todas las variantes fallan, el componente no pinta nada: la tarjeta sigue siendo legible sin icono roto.
- Las recetas de texto no renderizan hueco de imagen ni reproductor salvo que tengan una portada elegida.
- La captura avisa de que, si el vídeo no tiene subtítulos, su audio se envía al proveedor de IA para transcribirlo. La etapa «Transcribiendo el audio» se anuncia con `aria-live="polite"` y la barra no llega al final hasta que hay resultado.
- El detalle y la revisión comparten la misma composición: en escritorio el vídeo va grande y fijo en la columna izquierda, centrado en vertical en el área bajo la cabecera, y todo lo demás hace scroll en la columna derecha; en móvil, una columna con el vídeo después de la cabecera. Ambos conservan el título accesible.

## Portadas y miniaturas

- La edición de portada está retirada temporalmente del detalle y de la captura: no se muestra la imagen grande, ni la atribución, ni el botón «Cambiar portada», ni el selector de la revisión. El código de portadas se conserva para retomarlo más adelante.
- La biblioteca sigue mostrando la miniatura del vídeo de origen o la portada guardada. Lleva un `alt` que nombra la receta y, si la imagen falla, no deja un icono roto.
- La miniatura se usa como póster del reproductor social mientras carga el vídeo.
- Las recetas de texto sin miniatura no renderizan hueco de imagen.
- Los Shorts y las imágenes verticales se muestran completos sobre su propio fondo difuminado, sin barras negras.

## Recetario e ingredientes

- El recetario vive en `/recetario` y sus grupos son secciones con `section` y un `h2` asociado por `aria-labelledby`; el orden de lectura sigue el orden fijo de categorías.
- El índice del recetario es un `nav` con nombre accesible y enlaces de ancla a cada sección; cada enlace incluye el nombre de la categoría y su recuento como texto.
- Cada sección usa `scroll-mt-24` para que el encabezado fijo no tape el título al saltar desde el índice.
- La página de inicio es una lista plana sin encabezados de categoría, de modo que el orden de lectura coincide con el orden cronológico.
- El contador de cada grupo se muestra como texto, no como parte del encabezado accesible.
- El filtro de categoría usa una etiqueta asociada y el chip de filtro activo se puede quitar con teclado.
- La referencia «Paso N» de cada ingrediente es texto dentro del elemento del ingrediente, no un icono, y se omite cuando no existe.
- Los ingredientes de la revisión muestran los primeros ocho y un botón «Mostrar todos» con `aria-expanded` y `aria-controls`; no usan un bloque plegable.

## Bloque de consejos

Los consejos de receta se muestran en un bloque carmesí compartido por la revisión y el detalle. La etiqueta «Consejos»/«Tips» es un `h2` asociado a la sección con `aria-labelledby`, usa la misma familia monoespaciada de las etiquetas de chef y queda dentro del bloque, recortada sobre el borde superior con el fondo de la página.

- El bloque usa `accent-ink` como fondo y `accent-deep` para los consejos; la etiqueta usa `accent-ink` sobre `canvas`. Los pares de contraste se validan en `tests/unit/contrast.test.ts` y con axe en `tests/e2e/accessibility.spec.ts`.
- Los términos del glosario dentro del bloque conservan el subrayado de pincel y el anillo de foco visibles mediante el tono `deep` de `AnnotatedText`; se cubre en `tests/unit/components/annotated-text.test.tsx` y `tests/unit/components/recipe-tips.test.tsx`.
- A 375 px la etiqueta se ve completa y el bloque no provoca desbordamiento horizontal; se comprueba en `tests/e2e/tips-block.spec.ts`.
- El bloque no añade animación propia, así que respeta la preferencia de movimiento reducido sin lógica adicional.
- La etiqueta no se recorta porque el contenedor relativo y sus ancestros no usan `overflow-hidden`.

## Revisión de varias recetas

- La cola muestra un solo borrador a la vez y anuncia la posición con `aria-live="polite"`.
- Guardar y descartar avanzan al siguiente; el botón cambia de etiqueta («Guardar y siguiente», «Descartar y siguiente») para que el resultado de la acción sea predecible.
- Al terminar se muestra un resumen con las recetas guardadas y descartadas y dos acciones: ir a la biblioteca o procesar otro vídeo.
- Los avisos de parte fallida o de fuente truncada se anuncian con `role="status"` y no impiden guardar.
- Con una sola receta se conserva el comportamiento anterior y no se muestra el contador de posición.

## Pantalla de progreso de la captura

Mientras se procesa un vídeo o un texto, la captura sustituye el formulario por una tarjeta de progreso con una escena SVG cenital de una tabla de cortar: cuchillo de chef, tomate, cebolla o zanahoria según la etapa y un montón de piezas ya cortadas. La escena es la misma en todas las etapas; lo que cambia es el alimento y el texto, que reflejan las etapas reales que emite el servidor. La barra avanza por etapas y no llega al 100 % hasta que llega el resultado; si el navegador no recibe el flujo de eventos, muestra una barra indeterminada con el texto «Extrayendo la receta».

- El SVG es decorativo (`aria-hidden="true"`); la información viaja en el texto y en `aria-valuetext`. La escena no es la única fuente de información en ningún momento.
- En pantallas grandes la escena va a la izquierda y el estado a la derecha; en móvil se apilan y la barra queda al final.
- Los cambios de etapa se anuncian con `aria-live="polite"`, no en cada fotograma.
- Con `prefers-reduced-motion: reduce` las escenas se muestran estáticas y la barra pierde la animación, pero conserva los valores y el texto.
- Al fallar, el progreso desaparece, el error usa `role="alert"` y se ofrece «Reintentar».

## Tiempos, raciones y macros

Los tiempos de la receta son datos de la extracción y no se editan. La revisión usa la misma barra de resumen que el detalle: el tiempo activo y un botón que despliega preparación, cocción y espera. Solo los comensales siguen siendo editables para fijar la base de las cantidades.

- Los comensales de la revisión se ajustan con los botones − y + alrededor del valor, sin campo de texto ni flechas nativas, entre 1 y 50; los límites se desactivan y el valor se anuncia con `aria-live`.
- La marca «Estimado» permanece visible cuando la cifra la dedujo la extracción y desaparece al corregirla.
- El tipo de cocinado, el tipo de comida, el ingrediente principal y las etiquetas se muestran como insignias de texto, sin controles para cambiarlos.
- Las etiquetas son insignias de texto: no se pueden pulsar, seleccionar ni usar como filtro.
- La lista larga de ingredientes de la revisión muestra los primeros ocho y un botón «Mostrar todos» con `aria-expanded` y `aria-controls`; no usa un bloque plegable.

## Pantalla de receta

- La barra de resumen tiene tres columnas: tiempo activo con un botón que despliega preparación, cocción y espera; selector de raciones con botones − y + de 44 px; y dificultad. Las tres columnas se mantienen en móvil.
- Los tiempos se leen como «10 min» por debajo de una hora y como «1h 20min» a partir de una hora.
- La tarjeta «Información nutricional» muestra siempre Calorías, Proteínas, Carbohidratos y Grasas; la información adicional (bases por 100 g, por ración y total, peso total y notas) está plegada tras un botón con `aria-expanded` y `aria-controls`.
- El selector de raciones anuncia el valor con `aria-live`, desactiva los límites y explica cuándo la receta no tiene raciones.
- Las cantidades ajustadas se muestran como texto y ofrecen «Volver al original»; la nota de sal y especias aparece a partir de ×2.
- En escritorio el vídeo se queda fijo y centrado en vertical en la columna izquierda, dentro del área bajo la cabecera, mientras todo lo demás hace scroll. En móvil no se fija. Los Shorts limitan su altura para no tapar la receta.
- El orden de lectura es descripción, barra de resumen, ingredientes, utensilios, pasos, macros y origen.
- El selector de macros es un grupo con nombre accesible y botones con `aria-pressed`. Las bases sin peso total o sin comensales aparecen desactivadas y explican el motivo con `title`.
- Los macros antiguos sin base declarada se muestran como «Valores originales», sin selector, para no convertirlos a una base desconocida.

## Modos de chef

- Ajustes incluye un bloque «Modos» con un interruptor nativo (`role="switch"`, `aria-checked`) y nombre accesible. El objetivo táctil es de 44 px y la elección se guarda en el navegador.
- El modo The Bear es opcional y está desactivado por defecto; con él desactivado, todas las vistas muestran exactamente los pasos originales.
- Los personajes se muestran siempre como texto («Carmy · Chef ejecutivo»), nunca solo con color o icono.
- Cada paso narrado ofrece «Ver original» con `aria-expanded` y `aria-controls`; al abrirlo se muestra la instrucción original bajo una etiqueta. El control tiene un objetivo táctil de 44 px.
- La frase de cierre se anuncia como texto después de los pasos.
- Si el modo está activo pero la receta no tiene narración, la revisión muestra un aviso `role="status"` y los pasos originales; el detalle y el Service Mode siguen mostrando los originales sin bloquear nada.
- La etiqueta de dificultad temática («Nivel Estación», «Nivel Sous», «Nivel Carmy») se muestra solo como presentación junto a la dificultad real y no se guarda.
- El Service Mode mantiene el temporizador y la navegación con la duración original del paso; solo cambia el texto visible.

## Mise en place y temperaturas

- El mise en place se muestra como una lista de tareas sin numerar, con una etiqueta visible y una viñeta decorativa `aria-hidden`; no se cuenta como paso ni altera la numeración.
- En el detalle aparece antes de los ingredientes; en la revisión se muestra en modo compacto y solo lectura.
- Las temperaturas se leen como texto: valor, contexto traducido y, en inglés, también Fahrenheit. El contexto nunca depende solo del color.
- La insignia «Sugerida» / «Suggested» es texto visible y distingue las temperaturas que añade Konda de las que indica la fuente.
- Un paso sin temperaturas no renderiza ninguna fila ni deja un hueco.
- `tests/e2e/accessibility.spec.ts` ejecuta axe sobre el detalle y el Service Mode con mise y dos temperaturas y exige cero violaciones graves.

## Glosario y anotaciones

- El glosario vive en `/glossary` y se anuncia con un `h1` y una lista de entradas; cada entrada tiene un `id` estable para que el enlace del popover salte a ella con `scroll-mt-24`.
- El buscador tiene etiqueta asociada (`Buscar en el glosario`) y los filtros «Todo / Vocabulario / Técnicas» son enlaces con `aria-current="page"` cuando están activos. El contador se anuncia con `aria-live="polite"`.
- Los términos anotados son botones en línea con `aria-expanded` y `aria-controls`; una pincelada de tinta carmesí con textura de brocha seca bajo la palabra es la única señal visual y el texto no cambia de color.
- La definición se abre al pasar el ratón, al recibir foco o al tocar. Se cierra con Escape, con un clic fuera y al hacer scroll; en táctil se muestra como hoja inferior con el foco en el botón de cerrar y un enlace a la entrada del glosario.
- El popover se renderiza en un portal sobre `body`, así que no lo recorta ningún contenedor con `overflow`; el texto de la receta y el que se copia no incluyen marcas ni el contenido del popover.
- Las URLs y las direcciones de correo se excluyen de la anotación. El matcher conserva el texto original y solo envuelve las coincidencias.
- Las técnicas con vídeo muestran una miniatura con título y autor; el iframe de YouTube no se carga hasta abrir el diálogo. El botón se llama «Reproducir ejemplo: {título}» y el diálogo tiene título accesible, foco atrapado, cierre con Escape y clic fuera, y devuelve el foco a la miniatura al cerrarse.
- El iframe usa `youtube-nocookie.com`, `loading="lazy"` y un `title` con el nombre del vídeo. Cuando la técnica aparece dentro de un vídeo más largo, el reproductor usa `start`/`end` para abrir directamente el rango de la técnica y la tarjeta indica «Del 3:19 al 3:30». El enlace a YouTube conserva el minuto de inicio.
- `tests/e2e/accessibility.spec.ts` ejecuta axe sobre el detalle, el glosario y el diálogo del vídeo y exige cero violaciones graves.

## Recetario y menú de filtros

- El menú de filtros vive en el recetario: el disparador «Filtrar» es un botón con `aria-haspopup="dialog"`, `aria-expanded` y una insignia con el número de filtros activos.
- El menú usa un `<dialog>` nativo abierto con `showModal()`: tiene título accesible, atrapa el foco, se cierra con Escape o con un clic fuera y devuelve el foco al disparador.
- Cada portada es una imagen con texto alternativo («Portada de …») dentro de un botón con `aria-pressed`; «Todas las categorías» es la primera opción y también es un botón.
- Si una portada falta, la tarjeta muestra el nombre de la categoría sobre `bg-raised` y sigue siendo seleccionable.
- Los chips de filtros activos se anuncian como «Quitar filtro …» y «Limpiar filtros» devuelve el listado al estado inicial; el estado vacío filtrado ofrece el mismo enlace.
- El índice de categorías se alimenta de los grupos filtrados, así que no anuncia ninguna categoría sin resultados.
- Los campos de búsqueda, comida, estilo y tiempo conservan sus etiquetas asociadas y el foco visible. La cabecera y el pie del diálogo son fijos para que las acciones sigan al alcance con scroll.
- `tests/e2e/accessibility.spec.ts` ejecuta axe con el menú abierto a 375 y 1280 px y exige cero violaciones graves.

## Inicio y plan semanal

- Inicio se organiza en secciones con `aria-labelledby`: «Hoy», «Plan de la semana» y las recetas recientes. Cada día del plan es una `region` con nombre accesible a partir de su fecha.
- El día actual se distingue con un distintivo «Hoy» y el borde de acento, sin depender solo del color: el texto del distintivo lo nombra.
- Cada hueco (desayuno, comida, cena y merienda) se anuncia con su etiqueta y un botón «Añadir receta a {comida} del {día}»; retirar una receta usa «Quitar {título} del plan». Ambos objetivos son de 44 px.
- El selector de receta es un `<dialog>` nativo con título accesible, búsqueda etiquetada, cierre con Escape o con un clic fuera y foco devuelto al disparador. Los errores de búsqueda y guardado usan `role="alert"` y no cierran el diálogo.
- La navegación entre semanas usa enlaces con nombre accesible («Semana anterior», «Semana actual», «Semana siguiente») y la semana elegida queda en la URL.
- `tests/e2e/accessibility.spec.ts` recorre Inicio a 375 y 1280 px con el plan visible y exige cero violaciones graves.

## Captura y progreso

- La captura se presenta como una comanda: etiqueta mono, titular editorial, selector de origen, campo etiquetado y una única acción principal. Los modos «Desde un vídeo» y «Desde texto» son botones con `aria-pressed`, no un `tablist`, y cambiar de modo no envía el formulario.
- Los estados de sin clave, duplicado, error y reintento viven dentro del panel derecho. El aviso de error usa `role="alert"`; el duplicado y la falta de clave usan `role="status"`. El campo conserva su valor al alternar modos y al reintentar.
- La escena de progreso es decorativa (`aria-hidden`): la etapa se anuncia con `aria-live="polite"` y la barra es un `progressbar` con `aria-valuetext`. La barra nunca llega al 100 % antes de recibir el resultado.
- La escena frontal solo anima `transform` y `opacity`. Con `prefers-reduced-motion` se muestra una pose estática, sin bucle de corte ni pulso, y la etapa y la barra siguen visibles.
- `tests/e2e/accessibility.spec.ts` ejecuta axe sobre la captura inicial a 375 y 1280 px y sobre el progreso, y exige cero violaciones graves o críticas.

## Importación markdown y pendientes

- El selector de archivos es un `input[type="file"]` con etiqueta visible «Añadir archivo markdown», `accept=".md,.markdown,text/markdown"` y estado de importación anunciado con `role="status"`. Los errores usan `role="alert"`.
- La importación no requiere clave de IA: sin clave se muestra el aviso de configuración y el selector de archivos sigue disponible.
- La lista de pendientes usa un `h1`, una lista semántica y enlaces con nombre accesible. Cada fila muestra el archivo de origen y la fecha; la miniatura tiene texto alternativo y la fila sin imagen no deja un hueco vacío.
- El descarte pide confirmación explícita en línea y anuncia el fallo con `role="alert"`; cancelar no modifica la cola.
- La revisión de una pendiente reutiliza la revisión de la captura: botones nombrados, estados dinámicos anunciados, foco visible y consejos como lista no numerada.
- Los `select` usan un control compartido con `appearance-none`, reserva derecha de 40 px, indicador Phosphor decorativo (`aria-hidden`) y anillo de foco en el control nativo.
- `tests/e2e/accessibility.spec.ts` ejecuta axe sobre la captura con el selector de archivos a 375 y 1280 px, la lista de pendientes y la revisión de una pendiente, y exige cero violaciones graves o críticas.
- `tests/e2e/selects.spec.ts` comprueba a 375 y 1280 px que el texto no invade el indicador y que no hay desbordamiento horizontal.

## Límite de esta revisión

La revisión con teclado, axe y el árbol de accesibilidad está automatizada. **No se ha ejecutado una pasada manual con VoiceOver** en este entorno headless: queda como verificación humana recomendada antes de publicar, especialmente para el orden de foco dentro del diálogo del Service Mode y la lectura de los temporizadores.
