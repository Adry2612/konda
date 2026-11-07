# Proposal

## Why

La anotación del glosario está marcando falsos positivos: en «Coca-Cola» señala «cola» como forma de «colar», y el catálogo no reconoce términos clásicos como «mirepoix». Eso rompe la confianza en las definiciones y deja sin explicar palabras que sí se usan al cocinar.

## What Changes

- **Límites de anotación**: la coincidencia dejará de marcar términos dentro de compuestos unidos por guion, apóstrofo o guion bajo, y respetará los límites de palabra. «Coca-Cola» dejará de anotar «cola».
- **Protección de marcas y compuestos**: una lista pequeña y explícita de nombres propios y marcas conocidas (`coca-cola`, `coca cola`, etc.) quedará fuera de la anotación aunque contenga una palabra del catálogo.
- **Alias seguros**: se retira el alias ambiguo `cola` de `colar` y se revisan los alias que coinciden con palabras comunes no culinarias. Se conservan las formas verbales y participios que sí son inequívocos (`colado`, `colada`, `coladura`).
- **Cobertura clásica**: se añaden al catálogo `mirepoix`, `macedonia`, `batonnet`, `tourné` y `paysanne`, con término, alias y definición en español e inglés. `mirapoix` se reconocerá como alias de `mirepoix` para la falta ortográfica habitual.
- **Versión del catálogo**: se incrementa la versión para que la nueva cobertura y los alias retirados queden trazados.
- **Fuera de alcance**: corrección automática de erratas, coincidencia difusa, definiciones generadas por IA, edición del catálogo por la persona y cambios en la interfaz del glosario.

## Capabilities

### New Capabilities

Ninguna.

### Modified Capabilities

- `culinary-lexicon`: se refuerzan las reglas de coincidencia (límites de palabra, compuestos y protección de marcas), se retiran alias ambiguos y se amplía el catálogo con términos clásicos.

## Impact

- `lib/glossary/matcher.ts`: límites de palabra y frases protegidas.
- `lib/glossary/catalog.ts`: alias de `colar`, nuevas entradas y versión del catálogo.
- Pruebas del matcher y del catálogo, con casos de «Coca-Cola», «Coca Cola», «mirepoix» y los cortes nuevos.
- Documentación de las reglas en `docs/glossary.md`.
- Sin migraciones, sin dependencias nuevas y sin cambios en la API de extracción.
