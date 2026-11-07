# Tasks

## 1. Inicio plano

- [x] 1.1 Retirar la agrupación por categoría de `app/(app)/page.tsx` para que siempre renderice la cuadrícula plana, conservando búsqueda, filtros y estado vacío.
- [x] 1.2 Ajustar las pruebas y capturas de la biblioteca para comprobar que sin filtros no hay encabezados de categoría y el orden es por fecha.

## 2. Página de recetario

- [x] 2.1 Crear `app/(app)/recetario/page.tsx` que cargue todas las recetas y las agrupe con `groupRecipesByCategory`, omitiendo categorías vacías.
- [x] 2.2 Renderizar cada categoría como sección con `aria-labelledby`, recuento y tarjetas reutilizadas, con anclas `#category-<slug>` y margen para el header fijo.
- [x] 2.3 Añadir el índice de categorías presentes con enlaces de ancla y desplazamiento por teclado.
- [x] 2.4 Implementar el estado vacío del recetario con enlace a la captura.

## 3. Navegación y textos

- [x] 3.1 Añadir la entrada «Recetario» a `components/app-shell/main-nav.tsx` con su icono y su regla de sección activa.
- [x] 3.2 Traducir navegación, recetario, contadores y estado vacío en `messages/es.json` y `messages/en.json`.
- [x] 3.3 Actualizar `docs/accessibility.md` con el índice de categorías y las anclas.

## 4. Verificación

- [x] 4.1 Añadir pruebas de componente o e2e del recetario: agrupación, orden, omisión de categorías vacías, índice y estado vacío.
- [x] 4.2 Revisar a 375 px y 1280 px que inicio es plano, el recetario agrupa y el índice no desborda.
- [x] 4.3 Ejecutar `npm run lint`, `npm run typecheck`, `npm run test` y `npm run build`.
