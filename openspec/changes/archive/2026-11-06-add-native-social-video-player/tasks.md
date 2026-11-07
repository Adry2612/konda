# Tasks

## 1. Streaming social

- [x] 1.1 Crear `lib/ingestion/video-stream.ts` con selección de formato H.264, resolución de la URL directa de Instagram, descarga temporal de TikTok y caché de diez minutos; verificar con pruebas que simulan `yt-dlp` y comprueban formato, caché y limpieza.
- [x] 1.2 Crear `app/api/media/stream/route.ts` con sesión obligatoria, validación de TikTok/Instagram, soporte de `Range` (`200`/`206`), cabeceras de vídeo y errores `400`/`401`/`416`/`502`; verificar con pruebas de ruta para ambos proveedores, sin sesión, URL no admitida y rango.
- [x] 1.3 Eliminar `app/api/media/video/route.ts` y actualizar `SourceVideo` para usar `/api/media/stream`; verificar que no quedan referencias a la ruta antigua y que `npm run typecheck` pasa.
- [x] 1.4 Documentar en `docs/security.md` la ruta autenticada, la caché temporal de TikTok y la ausencia de almacenamiento permanente; verificar que el texto coincide con el comportamiento y las pruebas.

## 2. Reproductor nativo

- [x] 2.1 Crear `components/recipe/social-video-player.tsx` con controles propios de play/pausa, progreso, tiempo, silencio y pantalla completa, además de póster, carga, error, teclado y ARIA; verificar con pruebas de componente para reproducción, pausa, seek, silencio, error y teclado.
- [x] 2.2 Integrar el reproductor en `SourceVideo`/`RecipeVideo` para TikTok e Instagram, mantener YouTube con su iframe y unificar 9:16/16:9; verificar con pruebas de revisión y detalle, incluido el póster y el fallback externo.
- [x] 2.3 Actualizar `docs/accessibility.md` con controles, teclado, foco, etiquetas y formato vertical; verificar que la documentación coincide con los tests y el comportamiento.

## 3. Portadas fuera del detalle y la captura

- [x] 3.1 Quitar del detalle la imagen grande, la atribución, el botón «Cambiar portada» y las variables asociadas; verificar con una prueba del detalle que no se renderizan y que el póster del vídeo sigue usando `coverUrl`.
- [x] 3.2 Quitar de la captura el `CoverPicker` y `defaultCover`, y guardar con `cover = null`; verificar con pruebas de captura que no hay selector de portada y que la miniatura social se sigue guardando para la tarjeta.
- [x] 3.3 Ajustar `RecipeCard` y el póster, con sus pruebas, para confirmar que la miniatura sigue en la biblioteca y como póster; verificar con pruebas de tarjeta y detalle.
- [x] 3.4 Actualizar `docs/accessibility.md` y `design.md` con la retirada temporal de la edición de portada; verificar que la documentación coincide con la interfaz.

## 4. Guardado resistente

- [x] 4.1 Envolver la miniatura social en `try/catch` en `saveRecipeDraft` para que un fallo de descarga o subida no impida guardar; verificar con pruebas de guardado con miniatura inválida y subida fallida.

## 5. Integración y verificación

- [x] 5.1 Ejecutar `npm run lint`, `npm run typecheck`, `npm run test` y `npm run build`; verificar que todo pasa y que no se añadieron dependencias npm ni se exige `ffmpeg`.
- [x] 5.2 Probar con un TikTok y un Instagram públicos: reproducción, pausa, seek, silencio, pantalla completa, póster y tamaños a 375 px y 1280 px; verificar que el fallback externo aparece si el archivo no se puede resolver.
- [x] 5.3 Ejecutar `openspec validate add-native-social-video-player` y revisar que la spec delta y el design no contradicen `add-social-video-ingestion`; verificar que el cambio es válido.

## Workflow follow-up

- Archivar `add-social-video-ingestion` antes de archivar este cambio, o reconciliar ambas deltas de `recipe-library` al archivar.
- Archivar este cambio después de la revisión y verificación.

## 6. Rediseño de controles superpuestos

- [x] 6.1 Rehacer los controles como degradados superior e inferior, con título, plataforma, volumen, ajustes de velocidad, play/pausa central, tiempo, progreso, pantalla completa y enlace externo.
- [x] 6.2 Ocultar los controles mientras se reproduce y mostrarlos al pasar el ratón, al enfocar o al pausar.
- [x] 6.3 Actualizar las pruebas de componente y `docs/accessibility.md` con el nuevo menú de velocidad y la visibilidad de los controles.
