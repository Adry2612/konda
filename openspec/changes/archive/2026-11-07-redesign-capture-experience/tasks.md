# Tasks

## 1. Punto de partida

- [x] 1.1 Confirmar que `add-social-video-ingestion` está cerrado y que `capture-flow.tsx` compila; verificar con `npm run typecheck` y una lectura del diff de captura antes de tocar la presentación.
- [x] 1.2 Extraer del estado inicial de `capture-flow.tsx` los bloques de cabecera, formulario y estados a `components/capture/capture-stage.tsx` y `source-ticket.tsx` sin cambiar comportamiento; verificar que las pruebas existentes de captura siguen pasando.

## 2. Comanda de captura

- [x] 2.1 Implementar la composición editorial de dos columnas (`capture-stage`) con titular, etiqueta mono, nota de servicio y acción principal usando solo tokens existentes; verificar a 375 px y 1280 px sin desbordamiento.
- [x] 2.2 Sustituir el selector de píldoras por dos posiciones subrayadas y separar el estado `url`/`text` para conservar lo escrito; verificar con una prueba de componente que alternar modos no borra la entrada.
- [x] 2.3 Integrar los estados de sin clave, duplicado, error y reintento como notas del panel derecho, conservando la entrada y el foco; verificar cada estado con pruebas de componente y `role="alert"`/`status`.
- [x] 2.4 Revisar la jerarquía tipográfica y el espaciado de la comanda (etiqueta, titular, campo, ayuda, acción) y ajustar el copy si sobra; verificar con una revisión visual contra el tema y la prueba de contraste existente.

## 3. Escena frontal

- [x] 3.1 Crear `components/capture/front-board-scene.tsx` con tabla en alzado frontal, cuchillo de chef, tres variantes de ingrediente y cara cortada en `accent-ink`; verificar que el SVG es válido y que la escena es `aria-hidden`.
- [x] 3.2 Animar el ciclo de corte (subida, impacto, pieza separada) con Framer Motion usando solo `transform` y `opacity`; verificar que el ciclo se repite y que no anima propiedades de layout.
- [x] 3.3 Implementar la pose estática con movimiento reducido y conectarla a `ExtractionProgress`; verificar con una prueba que con `prefers-reduced-motion` no hay elementos animados y que la etapa y la barra siguen visibles.
- [x] 3.4 Integrar la escena en el panel de progreso (escena a la izquierda, etapa/barra/texto a la derecha; apilada en móvil) y ajustar el estado de finalización; verificar que la barra solo llega al 100 % al recibir el resultado.

## 4. Verificación

- [x] 4.1 Añadir una prueba e2e de captura a 375 px y 1280 px con extracción simulada: modos, error, duplicado y progreso; verificar que no hay desbordamiento y que el foco es visible.
- [x] 4.2 Ejecutar `axe` sobre la captura inicial y el progreso; verificar que no hay violaciones graves o críticas y registrar el resultado en `docs/accessibility.md`.
- [x] 4.3 Ejecutar `npm run lint`, `npm run typecheck`, `npm run test` y `npm run build`; verificar que todo pasa sin cambios en la lógica de extracción.

## Workflow follow-up

- Archivar el cambio tras la revisión visual y la verificación.
