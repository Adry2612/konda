# Tasks

## 1. Punto de partida y catálogo

- [x] 1.1 Confirmar que `add-prep-and-temperatures` está cerrado y que la migración `20261105250000` está aplicada; verificar con `supabase migration list` y `npm run typecheck` antes de crear la nueva migración.
- [x] 1.2 Definir el esquema Zod del perfil y de las recomendaciones (estilos, botellas, acompañamientos, bandas de precio, tiendas) y sus tipos; verificar con pruebas de campos válidos, límites y valores fuera de rango.
- [x] 1.3 Crear `lib/pairings/catalog.ts` con ~30 estilos (vino, cerveza, sidra, cóctel, sin alcohol) y ~60 botellas repartidas en seis bandas; verificar ids únicos, EAN válidos y que cada estilo tenga al menos una botella.
- [x] 1.4 Añadir acompañamientos de comida con rasgos y motivos, y la opción sin alcohol obligatoria; verificar que todo perfil puede recibir al menos una bebida sin alcohol y un acompañamiento.
- [x] 1.5 Escribir el script de verificación de EAN contra Open Food Facts y usarlo para marcar `retailers`, `verifiedAt` y `reviewedAt`; verificar que ninguna botella muestra Mercadona o Lidl sin verificación.
- [x] 1.6 Documentar en `docs/pairings.md` la cobertura real de supermercado, los tramos, la fecha de revisión y cómo añadir botellas; verificar que la documentación coincide con el catálogo.

## 2. Motor de maridaje

- [x] 2.1 Implementar el motor determinista que puntúa estilos a partir del perfil, con reglas, umbral y desempate estable; verificar con pruebas de que dos ejecuciones del mismo perfil devuelven el mismo orden.
- [x] 2.2 Implementar la generación de motivos por regla aplicada y su traducción a códigos ES/EN; verificar que cada estilo recomendado lleva al menos un motivo y que el precio no altera la puntuación.
- [x] 2.3 Implementar la escalera de presupuesto (una opción por banda, selección de bandas, banda vacía y estilo alternativo con umbral); verificar los casos de banda vacía con y sin alternativa.
- [x] 2.4 Implementar los acompañamientos por perfil y la separación entre bebidas alcohólicas y sin alcohol; verificar que «Ocultar alcohol» no deja la lista vacía.
- [x] 2.5 Cubrir los casos de referencia —pescado frito, cordero asado, curry picante, tarta de chocolate y paella— y verificar que el estilo esperado queda primero o en el grupo recomendado.
- [x] 2.6 Diseñar la función del motor para aceptar una lista de perfiles y un orden de menú, sin UI todavía; verificar con una prueba de dos perfiles que no rompe el caso de uno.

## 3. Persistencia y API

- [x] 3.1 Crear la migración `recipe_pairings` con RLS por usuario, unicidad por receta e idioma y cascada al borrar la receta; verificar en el SQL Editor del dashboard que se aplica sin error.
- [x] 3.2 Sincronizar `supabase/hosted-setup.sql`; verificar que un proyecto nuevo aplica el esquema completo sin pasos manuales.
- [x] 3.3 Añadir `inferPairingProfile` al contrato `AiProvider`, a Gemini (esquema estructurado, cadena de modelos y timeout) y al proveedor de ejemplo; verificar con pruebas de perfil válido, JSON inválido, timeout y error del proveedor.
- [x] 3.4 Implementar `POST /api/ai/pairings` con sesión, clave por cabecera, límite por usuario, carga de la receta con RLS, ejecución del motor, persistencia y regeneración; verificar 401 sin sesión, 400 sin clave, 429 por límite y respuesta correcta.
- [x] 3.5 Implementar `GET /api/pairings/bottle-image` con validación de EAN, consulta a Open Food Facts, timeout, caché y 404 para el respaldo; verificar que no acepta URLs arbitrarias y que un fallo no rompe la tarjeta.
- [x] 3.6 Guardar una instantánea mínima de cada botella y la versión del catálogo en la recomendación; verificar que una recomendación antigua sigue mostrando nombres y bandas si cambia el catálogo.

## 4. Presentación

- [x] 4.1 Crear el bloque «Para acompañar» con perfil visible, pestañas Bebidas/Acompañamientos, escalera de presupuesto, filtro de tienda, ocultar alcohol y aviso de consumo responsable; verificar con pruebas de componente cada control y estado.
- [x] 4.2 Integrar el bloque en el detalle después de pasos y macros, mostrando recomendaciones guardadas o la acción de generarlas; verificar que no desplaza ni oculta ingredientes, pasos o fuente.
- [x] 4.3 Implementar los estados sin clave, cargando, error y regenerar con enlaces accionables; verificar que sin clave no se llama al proveedor y que un error deja la receta intacta.
- [x] 4.4 Implementar las tarjetas de estilo y botella con foto, ilustración de respaldo, banda de precio, tienda verificada y atribución; verificar que una imagen rota se sustituye sin hueco.
- [x] 4.5 Añadir los textos ES/EN de estilos, motivos, tramos, tiendas, avisos y estados; verificar la paridad de claves con la prueba de i18n.
- [x] 4.6 Revisar la accesibilidad del bloque (teclado, foco, contraste, 375 px) y verificar con `axe` sin violaciones graves.

## 5. Integración y documentación

- [x] 5.1 Añadir una prueba e2e con una receta sembrada: generar recomendaciones con perfil simulado, ver la escalera, cambiar de tramo y tienda, ocultar alcohol, abrir acompañamientos y regenerar; verificar que la receta sigue visible.
- [x] 5.2 Probar el cambio de idioma a inglés y verificar que motivos, tramos y avisos se traducen y que los nombres de bodega no.
- [x] 5.3 Actualizar `docs/ai-provider.md` con `inferPairingProfile`, `docs/security.md` con la ruta y las claves, y `docs/pairings.md` con reglas, catálogo y cobertura; verificar que los códigos documentados coinciden con el código.
- [x] 5.4 Ejecutar `npm run lint`, `npm run typecheck`, `npm run test` y `npm run build`; verificar que todo pasa y que no se han añadido dependencias npm.

## Workflow follow-up

- Archivar el cambio tras la revisión y la verificación.

## 6. Ajustes de presentación y recetas propias

- [x] 6.1 Ocultar los tramos sin botellas y simplificar el selector de presupuesto a píldoras con los tramos disponibles.
- [x] 6.2 Generar automáticamente al abrir una receta con clave, con skeleton y sin botón de generación inicial.
- [x] 6.3 Separar acompañamientos y postres y obtenerlos de las recetas de la persona, sin forzar una sugerencia si no encaja ninguna.
- [x] 6.4 Sustituir los motivos en viñetas por un párrafo detallado en español e inglés.
- [x] 6.5 Actualizar el esquema de la recomendación, las pruebas, la documentación y la presentación de las bebidas.
- [x] 6.6 Evitar desbordamientos horizontales en el bloque y en el detalle desde 320 px con textos, bodegas y títulos largos.
- [x] 6.7 Limitar a dos botellas por estilo, mostrando la más asequible y la más alta disponible o dos del tramo elegido.
- [x] 6.8 Añadir referencias premium reales en los tramos altos para vino tranquilo, cava, champán y cerveza.
- [x] 6.9 Incluir una sección sin alcohol con cerveza 0,0, refresco y otra alternativa además de la mejor opción del perfil.
