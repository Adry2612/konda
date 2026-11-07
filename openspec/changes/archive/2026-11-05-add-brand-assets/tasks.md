# Tasks

## 1. Recursos de marca

- [x] 1.1 Copiar y redimensionar el logotipo principal a `app/icon.png` (512×512), `app/apple-icon.png` (180×180) y `public/konda-logo.png` (128×128), y regenerar `app/favicon.ico` a 48×48; verificar los tamaños con `sips -g pixelWidth -g pixelHeight`.
- [x] 1.2 Copiar y reducir la variante roja a `public/konda-red.png` (128×128); verificar que el archivo pesa menos de 100 KB.

## 2. Integración

- [x] 2.1 Sustituir el sello del encabezado por el logotipo rojo con `next/image`, manteniendo el nombre accesible del enlace; verificar con una captura a 375 px y 1280 px.
- [x] 2.2 Sustituir el sello de la pantalla de acceso por el logotipo principal con `alt="Konda"`; verificar que se ve y que no desborda en móvil.
- [x] 2.3 Comprobar que el favicon y el icono de iOS se sirven con los metadatos de Next; verificar con `curl` o en el navegador.

## 3. Verificación

- [x] 3.1 Ejecutar `npm run lint`, `npm run typecheck`, `npm run test` y `npm run build`; verificar que todo termina en verde.
- [x] 3.2 Actualizar `docs/accessibility.md` con el nombre accesible de ambos logotipos; verificar que coincide con la interfaz.
