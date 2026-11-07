# Tasks

## 1. Catálogo y coincidencia

- [x] 1.1 Crear `lib/glossary/catalog.ts` con 35–45 entradas de vocabulario y técnicas, término, alias, categoría y definición ES/EN; verificar que los ids son únicos y que cada entrada tiene ambos idiomas con una prueba de catálogo.
- [x] 1.2 Implementar `lib/glossary/matcher.ts` con tokenización, normalización sin acentos, índice por locale, prioridad a la coincidencia más larga, alias y exclusión de URLs/correos; verificar con pruebas de acentos, multi-palabra, solapes y ambos idiomas.
- [x] 1.3 Añadir pruebas de que el matcher no anida anotaciones, no marca palabras fuera del catálogo y conserva los índices del texto original; verificar que el texto reconstruido es idéntico al de entrada.

## 2. Anotación y definición

- [x] 2.1 Implementar `AnnotatedText` como Client Component con segmentos, pincelada de tinta carmesí, botones en línea y `aria-expanded`/`aria-controls`; verificar con pruebas de componente y de texto copiado sin marcas.
- [x] 2.2 Implementar el popover de definición en portal con posición fija, apertura por hover/foco/clic, cierre con Escape, clic fuera y scroll; verificar con pruebas de teclado y de recorte en contenedores con `overflow`.
- [x] 2.3 Implementar la variante de hoja inferior para punteros gruesos o menos de 640 px, con foco atrapado, botón de cerrar y enlace al glosario; verificar con una prueba de viewport móvil.
- [x] 2.4 Añadir el contenido del popover (término, tipo, definición y enlace a `/glossary#id`) y los textos ES/EN; verificar la paridad de claves con la prueba de i18n.

## 3. Glosario y navegación

- [x] 3.1 Crear `app/(app)/glossary/page.tsx` con búsqueda por término/alias/definición, filtros Todo/Vocabulario/Técnicas, contador, anclas y estado vacío; verificar con pruebas de página y búsqueda sin acentos.
- [x] 3.2 Añadir «Glosario» a `components/app-shell/main-nav.tsx` con icono Phosphor, estado activo, foco y etiqueta `sr-only` en móvil; verificar con pruebas de navegación y a 375 px.
- [x] 3.3 Añadir los textos de navegación, glosario, tipos y estados vacíos en `messages/es.json` y `messages/en.json`; verificar que la prueba de paridad pasa.

## 4. Integración en recetas

- [x] 4.1 Anotar descripción, nombres y notas de ingredientes y pasos en el detalle con `AnnotatedText`, sin tocar enlaces ni URLs; verificar con pruebas de componente y una receta sembrada con «mise en place» y «saltear».
- [x] 4.2 Integrar la misma anotación en la revisión del borrador sin modificar el borrador al abrir o cerrar definiciones; verificar con una prueba de que el objeto guardado conserva el texto original.
- [x] 4.3 Cubrir el estado sin términos conocidos y el cambio de idioma ES/EN; verificar que el texto sin coincidencias se renderiza igual que antes y que las definiciones cambian de idioma.

## 5. Verificación y documentación

- [x] 5.1 Añadir una prueba e2e: abrir una receta con término, abrir la definición con teclado y con clic, navegar al glosario, buscar, filtrar y cambiar a inglés; verificar que el foco y el cierre funcionan.
- [x] 5.2 Ejecutar `axe` sobre detalle, revisión y glosario; verificar que no hay violaciones graves y documentar el resultado en `docs/accessibility.md`.
- [x] 5.3 Ejecutar `npm run lint`, `npm run typecheck`, `npm run test` y `npm run build`; verificar que todo pasa y que no se ha añadido ninguna dependencia ni migración.

## 6. Vídeos de técnicas

- [x] 6.1 Añadir a `lib/glossary/catalog.ts` el campo opcional `video` con `startSeconds`/`endSeconds` y diez técnicas con vídeos verificados (avozmechef cuando explica la técnica y FCA en los cuatro casos sin tutorial); validar ids, títulos ES/EN, autor, marcas de tiempo y que solo las técnicas tengan vídeo.
- [x] 6.2 Crear `components/glossary/glossary-video.tsx` con miniatura, botón accesible, diálogo en portal, iframe diferido, foco atrapado, Escape, cierre exterior y enlace a YouTube.
- [x] 6.3 Integrar la miniatura y la marca «Vídeo» en el glosario y el aviso en el popover; añadir los textos ES/EN y comprobar la paridad de claves.
- [x] 6.4 Añadir pruebas de catálogo, componente, e2e de reproducción y axe del diálogo; documentar el comportamiento en `docs/accessibility.md`.
- [x] 6.5 Ejecutar `npm run lint`, `npm run typecheck`, `npm run test` y `npm run build`; verificar que todo pasa y que no se añade ninguna dependencia ni migración.

## Workflow follow-up

- Archivar el cambio tras la revisión de contenido y la verificación.
