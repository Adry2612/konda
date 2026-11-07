# Design

## Context

La receta actual guarda `steps` como `{ instruction, durationSeconds }` y no tiene ningún campo de preparación previa. La tabla `recipe_steps` solo conoce `instruction` y `duration_seconds`; `create_recipe` se ha redefinido en varias migraciones y la última versión vive en `20261105230000_recipe_styled.sql`. El detalle y la revisión comparten `RecipeSteps`; el Service Mode tiene su propio render del paso actual. La extracción larga trabaja con fragmentos (`recipeFragmentSchema`) y los fusiona antes de validar.

`add-social-video-ingestion` está en curso y actualiza el último `create_recipe`, el detalle y la revisión. Este cambio debe aplicarse después para partir de esa versión.

## Goals / Non-Goals

**Goals:**

- Detectar y conservar un mise en place opcional, sin inventarlo.
- Guardar temperaturas por paso con contexto y procedencia.
- Mostrarlas en revisión, detalle y Service Mode sin romper la numeración ni los temporizadores.
- Distinguir visualmente lo que dice la fuente de lo que Konda sugiere.
- Mantener compatibilidad con recetas antiguas.

**Non-Goals:**

- Editar o borrar mise en place y temperaturas durante la revisión.
- Termómetro en vivo, integración con sondas o recomendaciones de seguridad alimentaria.
- Convertir unidades a demanda o preferencias de °C/°F por usuario.
- Rellenar retroactivamente recetas antiguas.

## Decisions

### 1. Mise en place como lista opcional en la receta

`recipeDraftSchema` añade `miseEnPlace: string[] | null`, con máximo 12 tareas de 160 caracteres. Se guarda en `recipes.mise_en_place text[]` (nullable). No es un paso: no tiene duración ni posición y no entra en `recipe_steps`.

**Alternativas consideradas:** derivarlo siempre de los ingredientes (sería una lista de ingredientes, no de preparación); guardarlo como pasos con una bandera (contamina la numeración y el Service Mode); una tabla aparte (una relación 1:N para 12 cadenas es sobreingeniería).

### 2. Temperaturas como array por paso

`stepSchema` añade:

```ts
temperatures: Array<{
  celsius: number;          // 0–350
  context: "oil" | "oven" | "internal" | "water" | "other";
  source: "recipe" | "suggested";
}> // máximo 3, por defecto []
```

Un paso puede necesitar aceite a 180 °C y una temperatura interior de 75 °C; por eso es un array y no un único valor. El contexto evita ambigüedad y permite traducir la etiqueta. `source` distingue el dato de la fuente de la recomendación de Konda.

Se guarda en `recipe_steps.temperatures jsonb not null default '[]'` y se valida con Zod antes de insertar. La base de datos comprueba que sea un array, no el contenido completo; la aplicación es la fuente de verdad del esquema.

**Alternativas consideradas:** una sola temperatura por paso (insuficiente para freír y comprobar interior); texto libre dentro de la instrucción (no estructurado, no traducible); tabla `step_temperatures` (join y RLS extra para un dato pequeño).

### 3. Extracción: detectar, no inventar

El prompt y el esquema de fragmentos añaden:

- `miseEnPlace`: solo si la fuente tiene un bloque explícito de preparación previa; si no, `null`. Prohibido mover pasos a mise en place o completar tareas a medias.
- Si el modelo devuelve la preparación previa como primer paso con una etiqueta explícita (`Mise en place`, `Preparación previa`, `Preparativos` o `Preparación:`), el handler la mueve a `miseEnPlace` y la elimina de los pasos. Al leer una receta antigua se aplica la misma reclasificación, sin inventar tareas.
- `temperatures`: solo en pasos con operación térmica. Si la fuente dice una temperatura, `source: "recipe"` y el valor literal (normalizado a °C). Si la fuente describe la técnica pero no da temperatura, se permite **una** sugerencia por contexto con `source: "suggested"`. Nunca se marca una sugerencia como dato de la receta.
- Límites: 0–350 °C, máximo 3 por paso y un valor por contexto. El prompt prohíbe temperaturas para pasos sin calor (mezclar, emplatar, reposar) y no promete seguridad alimentaria.

La fusión de fragmentos:

- `miseEnPlace`: se toma la primera lista no nula, se deduplica por texto normalizado y se conserva el orden; si dos fragmentos aportan tareas, se concatenan sin duplicados.
- `temperatures`: se emparejan los pasos por índice dentro del fragmento; al fusionar, se conservan las temperaturas del paso resultante y se deduplican por `context`, priorizando `recipe` sobre `suggested`.
- Los pasos narrados (`styled`) no incluyen estos campos: son datos originales y se muestran igual con o sin modo chef.

**Alternativas consideradas:** pedir las temperaturas en un segundo paso de IA (más latencia y coste); calcularlas con una tabla fija por técnica (menos flexible y difícil de contextualizar); no sugerir nunca (muchas recetas quedarían sin el dato que motiva el cambio).

### 4. Persistencia y compatibilidad

- Migración nueva: `alter table public.recipes add column mise_en_place text[];` y `alter table public.recipe_steps add column temperatures jsonb not null default '[]'::jsonb;` con un `check (jsonb_typeof(temperatures) = 'array')`.
- Se redefine `create_recipe` partiendo de la última versión: inserta `mise_en_place` en `recipes` y `temperatures` en cada paso; el resto se mantiene igual. Se actualiza `supabase/hosted-setup.sql`.
- `saveRecipeDraft`, las consultas y los tipos de `RecipeDetail` transportan ambos campos. Las filas antiguas leen `null` y `[]`; no se rellenan.
- Las recetas se pueden reprocesar en el futuro para obtener los datos, pero no es parte de este cambio.

### 5. Presentación del mise en place

En el detalle, después de la cabecera/estadísticas y antes de los ingredientes, se muestra un bloque:

- Etiqueta mono `Mise en place` y subrayado corto en `accent-ink`.
- Lista de tareas en una columna, con un rombo pequeño como viñeta (no números).
- Borde izquierdo de 2 px en `accent-ink` y fondo `surface`; sin sombra.
- Si no hay mise en place, no se renderiza nada.

En la revisión se muestra el mismo bloque en modo compacto, solo lectura, antes de los ingredientes. No se puede editar en este cambio; el aviso de alcance lo deja claro en el proposal.

### 6. Presentación de temperaturas

`StepTemperatures` recibe el array y el locale:

- Español: `180 °C · aceite`.
- Inglés: `180 °C / 356 °F · oil`.
- `source: "suggested"` añade una insignia ámbar `Sugerida` / `Suggested`.
- Contextos traducidos: aceite/oil, horno/oven, interior/internal, agua/water, otro/other.
- Si el array está vacío, no se renderiza ninguna fila.

Se usa bajo la instrucción y la duración en `RecipeSteps` y en el Service Mode. En el Service Mode no altera el temporizador ni el estado del paso; solo añade la fila. Con narración chef activa, la temperatura sigue visible porque pertenece al dato original.

### 7. Unidades y redondeo

Se almacena siempre en Celsius. `formatTemperature` convierte a Fahrenheit con `Math.round(celsius * 9 / 5 + 32)` y muestra `°C / °F` solo en inglés. En español se muestra solo °C. No hay preferencia por usuario en este cambio.

### 8. Pruebas

- Esquema: mise null/array, límites de 12 y 160; temperaturas 0–350, contextos, máximo 3, deduplicación por contexto.
- Extracción: proveedor simulado con temperatura de fuente, sugerida, paso sin calor y valor fuera de rango; fusión de fragmentos con mise y temperaturas.
- Persistencia: migración aplicable dos veces; pgTAP del `create_recipe` con y sin campos; consulta que devuelve `null`/`[]` en recetas antiguas.
- Presentación: bloque de mise presente/ausente y no numerado; temperaturas ES/EN, sugerida, paso sin temperatura; Service Mode con y sin temperaturas.
- e2e: receta sembrada con mise y dos temperaturas; revisión, detalle y Service Mode; cambio de idioma a inglés y comprobación de °F.
- axe y contraste de la insignia ámbar.

## Risks / Trade-offs

- **La IA sugiere una temperatura inadecuada** → rango validado, insignia «Sugerida», prompt restrictivo y documentación de que no es una garantía de seguridad alimentaria.
- **Sobreinformar los pasos** → máximo 3 temperaturas, una por contexto y solo en pasos térmicos; la fila es compacta.
- **La fusión de fragmentos pierde datos** → pruebas específicas de mise y temperaturas en varias partes; prioridad a `recipe` sobre `suggested`.
- **Cambio del `create_recipe` con migraciones encadenadas** → partir de la última versión, migración idempotente y prueba pgTAP sobre una base reseteada.
- **Recetas antiguas sin datos** → no se inventan; la interfaz no muestra huecos.
- **Conversión a °F confusa** → se muestra junto a °C, nunca en solitario.

## Migration Plan

1. Añadir columnas con valores por defecto seguros (`mise_en_place` nulo, `temperatures` array vacío).
2. Redefinir `create_recipe` y sincronizar `hosted-setup.sql`.
3. Desplegar esquema y después la interfaz; el orden inverso dejaría campos sin leer, pero no rompería datos.
4. Reversión: las columnas nuevas pueden quedarse sin uso; la interfaz anterior ignora los campos. No se borran datos.
