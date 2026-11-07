# Glosario culinario

## Alcance

El glosario anota de forma determinista los términos del catálogo
(`lib/glossary/catalog.ts`) dentro de recetas y descripciones. No usa IA, no
corrige erratas automáticamente y no modifica el texto original: solo decide qué
fragmentos abren una definición.

## Límites de anotación

Una coincidencia se rechaza si el carácter inmediatamente anterior a su inicio o
el inmediatamente posterior a su final es:

- una letra (`\p{L}`),
- un número (`\p{N}`),
- un guion (`-`),
- un apóstrofo (`'` o `’`),
- un guion bajo (`_`).

La puntuación normal —coma, punto, punto y coma, paréntesis o espacio— no
bloquea la anotación. El matcher conserva siempre los índices y el texto
originales.

| Texto | Resultado |
| --- | --- |
| `Coca-Cola` | sin anotación: `Cola` empieza después de un guion |
| `coca_cola` | sin anotación: el guion bajo bloquea ambos extremos |
| `cola-de-caballo` | sin anotación: el término interior está unido por guiones |
| `colar, luego servir` | se anota `colar`; la coma no bloquea |

## Frases protegidas

`GLOSSARY_PROTECTED_PHRASES` contiene marcas y nombres propios que nunca se
anotan aunque incluyan una palabra del catálogo. Las frases se comparan
normalizadas (minúsculas y sin acentos) y se tratan igual que las URLs y las
direcciones de correo.

Lista inicial:

- `coca-cola`
- `coca cola`

La lista es explícita y pequeña a propósito: una marca nueva se añade a mano
cuando se detecte, en lugar de deducirla por mayúsculas o por heurísticas.

## Alias seguros

El alias `cola` se retiró de `colar` porque coincide con un sustantivo común
(«la cola del pescado», «cola de caballo») y con una marca. Se conservan las
formas inequívocas:

- `colado`
- `colada`
- `coladura`
- `cuela`
- `cuelan`

| Texto | Resultado |
| --- | --- |
| `la cola del pescado` | sin anotación |
| `deja el caldo colado` | se anota como `colar` |
| `pasa la colada` | se anota como `colar` |

## Términos nuevos

El catálogo pasa de 37 a 42 entradas y la versión sube a `2026-11-07.1`. Las
entradas nuevas no declaran vídeo: el vídeo es opcional y no se inventan IDs.

| Término | Alias | Tipo | Categoría |
| --- | --- | --- | --- |
| `mirepoix` | `mirapoix` | vocabulario | preparación |
| `macedonia` | `macedoine`; inglés `macédoine` | técnica | corte |
| `batonnet` | `batonete` | técnica | corte |
| `tourné` | `tourne`, `torneado` | técnica | corte |
| `paysanne` | `paisana` | técnica | corte |

`mirapoix` se reconoce como alias de `mirepoix`: la definición y el término
mostrado siguen siendo `mirepoix`.

## Verificación

```bash
npx vitest run tests/unit/glossary-matcher.test.ts tests/unit/glossary-catalog.test.ts
npm run lint
npm run typecheck
npm run test
npm run build
```

Las pruebas del matcher cubren los compuestos, la lista de protección, el alias
retirado, los términos nuevos en español e inglés y la reconstrucción exacta del
texto. Las del catálogo comprueban las 42 entradas, los ids únicos, los dos
idiomas, la versión y la ausencia de vídeo en las entradas nuevas.
