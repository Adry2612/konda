# Tasks

## 1. Identificador de vídeo

- [x] 1.1 Crear `lib/recipes/youtube.ts` con `youTubeVideoId(url)` para `watch`, `shorts`, `embed`, `live`, `youtu.be` y `youtube-nocookie`, devolviendo `null` para URLs no reconocidas; verificar con pruebas unitarias de cada formato y de parámetros adicionales.
- [x] 1.2 Exponer `youTubeThumbnailUrl(id)` y `youTubeEmbedUrl(id)` a partir del identificador; verificar que la miniatura usa `mqdefault` y el embed `youtube-nocookie`.

## 2. Reproductor en el detalle

- [x] 2.1 Crear `components/recipe/source-video.tsx` con el iframe 16:9, `loading="lazy"`, `allowFullScreen`, `referrerPolicy` y `title` traducido; verificar con una prueba de componente que el `src` corresponde al vídeo y que sin identificador no renderiza nada.
- [x] 2.2 Integrar el reproductor en `app/(app)/recipes/[id]/page.tsx` antes de ingredientes y pasos, manteniendo el enlace externo y el caso de receta de texto; verificar abriendo una receta de YouTube y una de texto.
- [x] 2.3 Añadir los textos del reproductor en ES/EN; verificar con la prueba de paridad de claves.

## 3. Miniatura en el listado

- [x] 3.1 Crear `components/library/video-thumbnail.tsx` como componente cliente que oculta la imagen si falla la carga; verificar con una prueba que un error de carga deja la tarjeta sin imagen rota.
- [x] 3.2 Integrar la miniatura en `components/library/recipe-card.tsx` con `next/image`, `alt` que nombra la receta y sin hueco para recetas de texto; verificar con pruebas de componente para ambos casos.
- [x] 3.3 Añadir `i.ytimg.com` a `images.remotePatterns` en `next.config.ts` y confirmar que `npm run build` sirve la imagen sin errores de dominio.

## 4. Vídeo en la revisión del borrador

- [x] 4.0 Mostrar el vídeo durante la revisión: Short en columna lateral y vídeo horizontal a ancho completo, sin reproductor para recetas de texto; verificar con pruebas de componente y capturas a 375 px y 1280 px.

## 5. Accesibilidad y verificación

- [x] 5.1 Revisar con teclado y axe el reproductor y las tarjetas; documentar el resultado en `docs/accessibility.md`.
- [x] 5.2 Ejecutar `npm run lint`, `npm run typecheck`, `npm run test` y `npm run build`; verificar que todo termina en verde.
- [x] 5.3 Revisar a 375 px y 1280 px que la miniatura y el reproductor no desbordan; adjuntar una captura al resumen.

## Workflow follow-up

- Archivar el cambio y comprobar que `openspec validate --all --strict` sigue pasando.
