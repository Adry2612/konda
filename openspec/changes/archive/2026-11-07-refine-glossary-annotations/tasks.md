# Tasks

## 1. Límites y alias seguros

- [x] 1.1 Añadir al matcher la comprobación de límites antes y después de la coincidencia (letras, números, guion, apóstrofo y guion bajo) y verificar con pruebas que «Coca-Cola», `coca_cola` y `cola-de-caballo` no se anotan, mientras «colar,» sí se anota.
- [x] 1.2 Añadir una lista explícita de frases protegidas (`coca-cola`, `coca cola`) y verificar que el matcher las excluye igual que URLs y correos, sin afectar a «colar» fuera de la marca.
- [x] 1.3 Retirar el alias `cola` de `colar`, conservar `colado`/`colada`/`coladura` y añadir `cuela`/`cuelan`; verificar que «la cola del pescado» no se anota y que «colado» y «colada» siguen anotándose.

## 2. Cobertura clásica

- [x] 2.1 Añadir `mirepoix` (con alias `mirapoix`), `macedonia`, `batonnet`, `tourné` y `paysanne` al catálogo con término, alias y definición ES/EN; verificar que el catálogo tiene 42 entradas, ids únicos y ambos idiomas.
- [x] 2.2 Subir `GLOSSARY_CATALOG_VERSION` a `2026-11-07.1` y verificar que las entradas nuevas no declaran vídeo y que la prueba de catálogo sigue pasando.
- [x] 2.3 Añadir pruebas del matcher para `mirepoix`, `mirapoix` y los cuatro cortes nuevos en español e inglés; verificar que cada uno se anota y que el texto reconstruido sigue siendo idéntico.

## 3. Documentación y verificación

- [x] 3.1 Crear `docs/glossary.md` con las reglas de límites, la lista de protección, los alias retirados y los términos nuevos; verificar que los ejemplos documentados coinciden con las pruebas.
- [x] 3.2 Ejecutar `npm run lint`, `npm run typecheck`, `npm run test` y `npm run build`; verificar que todo pasa y que no se añade ninguna dependencia ni migración.

## Workflow follow-up

- Archivar el cambio después de la revisión de contenido y la verificación.
