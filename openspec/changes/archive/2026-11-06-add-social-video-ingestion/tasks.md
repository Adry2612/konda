# Tasks

## 1. Fuentes y modelo de datos

- [x] 1.1 Ampliar `classifySource` para aceptar TikTok e Instagram, incluidos enlaces cortos, y rechazar el resto de plataformas; verificar con `tests/unit/ingestion-source.test.ts`.
- [x] 1.2 Añadir `tiktok` e `instagram` a `sourceKindSchema`, `ExtractInput` y al borrador; verificar con `npm run typecheck` y las pruebas de esquema.
- [x] 1.3 Crear la migración idempotente que añade `tiktok` e `instagram` a `public.source_kind` y sincronizar `supabase/hosted-setup.sql`; verificar que el SQL se puede aplicar dos veces sin error.
- [x] 1.4 Crear `lib/recipes/video-source.ts` con plataforma, URL externa, URL de embed, formato vertical y `null` para URL no reconocible; verificar con pruebas de YouTube, TikTok, Instagram y enlaces inválidos.

## 2. Metadatos y transcripción

- [x] 2.1 Generalizar la obtención de transcripción a `lib/ingestion/video-transcript.ts` conservando subtítulos, pista original, descripción y capítulos de YouTube; verificar que las pruebas actuales de YouTube siguen pasando y añadir casos de TikTok/Instagram.
- [x] 2.2 Implementar la descarga de audio o archivo muxado sin `ffmpeg`, con formatos preferidos, directorio temporal, límite de tamaño, limpieza y errores accionables; verificar con pruebas que simulan `yt-dlp`.
- [x] 2.3 Añadir `transcribeMedia` al contrato `AiProvider`, a Gemini (inline para archivos pequeños y Files API para grandes) y al proveedor de ejemplo; verificar con pruebas de transcripción válida, respuesta vacía, error del proveedor y tiempo agotado.
- [x] 2.4 Integrar la transcripción de audio en `lib/ai/handler.ts`: resolución de URL canónica, `sourceKind` correcto, etapa `transcribing`, fallback a texto y errores diferenciados; verificar con pruebas del handler para TikTok/Instagram con subtítulos, descripción, audio y fallo.
- [x] 2.5 Actualizar `docs/ai-provider.md` con `transcribeMedia`, el envío de audio al proveedor y los límites; verificar que el ejemplo y los códigos de error documentados coinciden con el código.

## 3. Captura, progreso y errores

- [x] 3.1 Aceptar URLs de TikTok e Instagram en `capture-flow.tsx`, enviar el tipo de entrada correcto, mostrar la etapa «Transcribiendo el audio» y ofrecer el cambio a texto; verificar con pruebas de componente.
- [x] 3.2 Añadir en `messages/es.json` y `messages/en.json` los textos de fuentes, etapa, errores de login/privacidad/audio y aviso de envío de audio; verificar que ambos locales tienen las mismas claves.
- [x] 3.3 Mapear los códigos nuevos (`social_login_required`, `social_unavailable`, `media_unavailable`, `transcription_failed`, `transcription_empty`) a mensajes y acciones en la captura; verificar con pruebas de cada caso y sin detalles internos del proveedor.

## 4. Vistas y portada

- [x] 4.1 Refactorizar `SourceVideo`/`RecipeVideo` para aceptar YouTube, TikTok e Instagram, con embed oficial en YouTube/TikTok, reproductor nativo en Instagram, formato vertical 9:16, título accesible y enlace externo de respaldo; verificar con pruebas de revisión y detalle, incluido el caso de vídeo no disponible.
- [x] 4.2 Adjuntar la miniatura de la fuente al borrador y guardarla en `recipe-covers` al persistir, validando host permitido, `https`, tamaño y tipo, con limpieza si la subida falla; verificar con pruebas de guardado y de miniatura inválida.
- [x] 4.3 Usar la portada social guardada en la tarjeta y el detalle, con texto alternativo que nombra la receta y sin icono roto si falta; verificar con pruebas de `RecipeCard` y del detalle.
- [x] 4.4 Actualizar `docs/accessibility.md` y `docs/security.md` con reproductores, formato vertical, títulos accesibles, cookies de TikTok y envío de audio al proveedor; verificar que la documentación coincide con los textos y el comportamiento.

## 5. Integración y verificación

- [x] 5.1 Aplicar la migración en el proyecto de Supabase y verificar con datos reales que una receta de TikTok y otra de Instagram se guardan y se leen con su `source_kind` y su URL canónica.
- [x] 5.2 Probar con un TikTok público y un Instagram público (o su error de login si la plataforma lo exige): subtítulos, descripción, transcripción de audio real, portada y reproductores a 375 px y 1280 px.
- [x] 5.3 Ejecutar `npm run lint`, `npm run typecheck`, `npm run test` y `npm run build`; verificar que todo pasa y que no se han añadido dependencias npm ni se exige `ffmpeg`.

## Workflow follow-up

- Archivar el cambio después de la revisión y verificación.
