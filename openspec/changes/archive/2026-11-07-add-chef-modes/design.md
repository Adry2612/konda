# Design

## Context

Ver `proposal.md` — Why.

La extracción devuelve un `RecipeDraft` validado y el handler lo envía al cliente; el cliente lo guarda con `saveRecipeDraft` → `create_recipe`. Las preferencias del usuario (clave de IA) viven en `localStorage` y viajan a la API en cabeceras (`x-ai-key`). Los ajustes tienen un único bloque, `AiSettings`. El Service Mode es un componente de cliente que recibe los pasos de la receta. El prompt aportado por el usuario mezcla dos cosas: una ficha técnica (nombre, dificultad, tiempos, ingredientes) y la reescritura de pasos por personajes.

## Goals / Non-Goals

**Goals:**

- Un modo opcional que no pueda romper la extracción ni alterar datos.
- Conservar la precisión técnica de cada paso.
- Dejar la puerta abierta a otros modos sin rehacer la arquitectura.

**Non-Goals:**

- Cambiar la ficha técnica (título, ingredientes, tiempos, macros).
- Reescribir recetas ya guardadas desde el detalle (solo se narra al extraer).
- Voz, imágenes o sonidos de los personajes.
- Citar diálogos o textos reales de la serie: solo se imita el tono.

## Decisions

### 1. Preferencia local y cabecera

El modo se guarda en `localStorage` bajo `konda.chefMode` con el valor `"bear"` o ausente. Un pequeño módulo `lib/chef-modes/preference.ts` expone lectura, escritura y suscripción, con el mismo patrón que las credenciales de IA. El cliente envía `x-chef-mode: bear` en la petición de extracción solo cuando está activo.

Alternativa descartada: guardarlo en el perfil de Supabase. Añade migración y red por una preferencia de presentación, y las credenciales ya se guardan en el navegador.

### 2. La narración es una capa, no una receta distinta

La extracción estándar no cambia. Si llega la cabecera del modo, el handler hace una **segunda llamada** `narrateRecipe(draft, mode)` por cada borrador devuelto. Su resultado se valida y se adjunta como `styled` en el borrador:

```ts
type StyledRecipe = {
  mode: "bear";
  closing: string;
  steps: { speaker: "sydney" | "carmy" | "richie" | "marcus"; instruction: string }[];
};
```

La instrucción original nunca se sobrescribe. En base de datos, `styled` es una columna `jsonb` nullable en `recipes`, de modo que activar o desactivar el modo es solo un cambio de presentación.

Alternativa descartada: pedir la narración en la misma llamada de extracción. Haría el esquema más pesado (Gemini ya rechazó esquemas complejos), mezclaría objetivos y un fallo del estilo tiraría la extracción entera.

### 3. Validación de la narración

`lib/chef-modes/validate.ts` comprueba antes de aceptar la narración:

1. Hay exactamente un paso narrado por cada paso original, y el personaje pertenece al catálogo.
2. Cada paso narrado contiene todos los números del original (cantidades, temperaturas y duraciones), comparados como secuencias de dígitos y decimales. Si un paso falla, ese paso se sustituye por el texto original con el personaje conservado; si fallan más de la mitad, se descarta toda la narración.
3. La frase de cierre existe y no supera los 160 caracteres.

Cualquier fallo de la llamada, del formato o del tiempo deja `styled` en `null` y el borrador sigue su camino. Las llamadas tienen su propio tiempo máximo (25 s) y un solo intento por modelo de la cadena existente.

### 4. Asignación de personajes

El prompt define el catálogo y la regla de asignación del prompt original (Sydney: mise en place; Carmy: cocción crítica; Richie: emplatado; Marcus: repostería y reposos), con el tono de cada uno y la instrucción de no inventar ingredientes, cantidades ni tiempos. El prompt original se adapta: se descarta la ficha técnica (la receta ya la tiene y no debe cambiar) y se conservan las reglas de estilo, la jerga profesional y el cierre.

La etiqueta de dificultad temática es una correspondencia visual fija (fácil → «Nivel Estación», media → «Nivel Sous», difícil → «Nivel Carmy») que se calcula en la presentación y no se guarda.

### 5. Catálogo extensible

`lib/chef-modes/catalog.ts` define `CHEF_MODES` con el identificador, el nombre, los personajes y la clave de traducción. Hoy solo contiene `bear`. La preferencia, el prompt y las vistas leen de ese catálogo, así que otro modo se añadiría sin tocar la extracción.

### 6. Vistas

- **Ajustes**: bloque «Modos» con un interruptor accesible (`role="switch"`) y la descripción.
- **Revisión y detalle**: cada paso muestra el personaje como texto (por ejemplo «Sydney · Sous chef») y la instrucción narrada; un control «Ver original» revela el texto original de ese paso. El cierre aparece al final de los pasos.
- **Service Mode**: muestra personaje e instrucción narrada; el temporizador sigue leyendo la duración del paso original.

Con el modo desactivado, o sin `styled`, todas las vistas renderizan exactamente lo de hoy.

### 7. Contrato y base de datos

El borrador gana `styled` opcional (`null` por defecto). `create_recipe` lo guarda y `queries.ts` lo lee. Una migración idempotente añade `styled jsonb` y `hosted-setup.sql` se sincroniza. El esquema de extracción que ve Gemini no cambia.

## Risks / Trade-offs

- **Coste: una llamada extra por receta con el modo activo** → solo con el modo activo y una llamada por borrador; en vídeos largos se hace tras la fusión, no por fragmento.
- **El modelo puede perder un valor técnico** → validación numérica por paso con respaldo al texto original.
- **Derechos sobre la serie** → solo se imita el tono y se evita reproducir frases reales; el modo se describe como «inspirado en».
- **Tono que moleste en la cocina** → es opcional y reversible al instante, con acceso al texto original.
- **Una receta guardada sin modo no puede narrarse después** → se documenta; narrar desde el detalle queda como mejora futura.

## Migration Plan

Aplicar la migración (columna nullable) en Supabase. Rollback: la columna se ignora y la app sigue usando los pasos originales.

## Open Questions

Ninguna que cambie el alcance. La redacción final del prompt se ajusta con ejemplos reales.
