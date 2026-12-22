import {
  FileState,
  GoogleGenAI,
  ThinkingLevel,
  createPartFromBase64,
  createPartFromUri,
} from "@google/genai";
import type { Part } from "@google/genai";
import { z } from "zod";
import { AiProviderError } from "@/lib/ai/errors";
import type {
  AiProvider,
  ExtractInput,
  NarrationInput,
  PairingProfileInput,
  Substitution,
  SubstitutionInput,
  TranscriptionInput,
} from "@/lib/ai/types";
import {
  fragmentListSchema,
  recipeListSchema,
  styledRecipeSchema,
  type RecipeDraft,
  type RecipeFragment,
  type StyledRecipe,
} from "@/lib/schemas/recipe";
import {
  dishProfileSchema,
  type DishProfile,
} from "@/lib/pairings/schema";
import { normalizeTags } from "@/lib/recipes/tags";
import { withNormalizedTipsPayload } from "@/lib/recipes/tips";

const DEFAULT_MODEL = "gemini-3.5-flash-lite";

/**
 * Modelos estables medidos contra la API real. Los alias `*-latest` apuntan
 * al modelo más nuevo y estuvieron saturados; la cadena evita depender de uno.
 */
const MODEL_CHAIN = [
  "gemini-3.5-flash-lite",
  "gemini-3.1-flash-lite",
  "gemini-3.6-flash",
] as const;

const TRANSCRIPTION_TIMEOUT_MS = 120_000;
const INLINE_MEDIA_LIMIT = 20 * 1024 * 1024;

const TRANSCRIPTION_RULES = `Eres un transcriptor literal de recetas en vídeo.
Devuelve solo texto plano: la transcripción del habla y el texto relevante que aparezca en pantalla.

Reglas:
- Transcribe lo que se dice, sin resumir y sin interpretar.
- Incluye ingredientes, cantidades, unidades, temperaturas y tiempos tal como aparecen.
- Incluye el texto en pantalla que forme parte de la receta (ingredientes, pasos, títulos).
- Describe brevemente una acción visual solo si aporta un dato que no está en el audio ni en el texto.
- No inventes ingredientes, cantidades ni pasos.
- No añadas introducciones, conclusiones ni marcas de tiempo.
- Mantén el idioma original de la fuente.
- Si no hay voz ni texto aprovechable, devuelve una cadena vacía.`;

const DEFAULT_TIMEOUT_MS = 25_000;
const MAX_ATTEMPTS = 3;
const MAX_SUBSTITUTIONS = 8;

const substitutionResponseSchema = z.object({
  suggestions: z
    .array(
      z.object({
        ingredient: z.string().trim().min(1).max(120),
        substitute: z.string().trim().min(1).max(160),
        reason: z.string().trim().min(1).max(240),
      }),
    )
    .max(MAX_SUBSTITUTIONS),
});

const EXTRACTION_RULES = `Eres un cocinero técnico que normaliza recetas.
Devuelve exclusivamente JSON que cumpla el esquema: un objeto con "recipes", una entrada por cada receta distinta de la fuente.

Reglas:
- Si la fuente contiene varias recetas, devuelve una entrada por cada una, en el orden en que aparecen.
- No inventes ingredientes, cantidades, tiempos ni pasos que no aparezcan en la fuente.
- Extrae la cantidad y la unidad siempre que la fuente las indique, aunque estén dichas en voz alta o en otro idioma. Ejemplos: "dos cucharadas de aceite" → quantity: 2, unit: "cucharada"; "500 gramos de harina" → quantity: 500, unit: "g"; "media cebolla" → quantity: 0.5, unit: "unidad". Usa quantity: null y note: "al gusto" solo para sal, pimienta y especias cuando la fuente no dé cantidad.
- Usa unidades en español: g, kg, ml, l, cucharada, cucharadita, unidad, diente, rebanada, pizca.
- Tiempos: prepMinutes son los minutos de trabajo activo (manos ocupadas); cookMinutes los minutos en fuego u horno hasta que el plato esté listo; waitMinutes los minutos de espera sin trabajar (marinado, reposo, levado, enfriado). No sumes la espera a la preparación ni a la cocción. Si un tiempo no aparece en la fuente, usa null.
- servings es el número entero de personas para las que es la receta, entre 1 y 50. Si la fuente lo indica, usa esa cifra y servingsEstimated: false. Si no lo indica, estímalo con sensatez y usa servingsEstimated: true.
- difficulty: easy | medium | hard.
- mealType: breakfast | lunch | dinner | snack.
- dishType: spoon | quick | gourmet.
- category: rice | pasta | meat | fish | vegetables | legumes | soups | eggs | salads | sauces | desserts | breakfast | appetizers | other.
- cookingMethod: oven | pan | grill | stew | boil | fry | steam | raw | other, según cómo se cocine el plato.
- mainIngredient: el ingrediente principal del plato, en una o dos palabras.
- foodType: sweet | savory | baking | sauce | bread | drink, según la naturaleza del plato (dulce, salado, repostería, salsa, panadería o bebida). Asigna siempre uno, el que mejor describa el plato.
- isFit: true solo si la fuente comunica una intención fit o saludable (por ejemplo «fit», «saludable», «light», «alto en proteína») y los macros estimados la respaldan (proteína razonable y calorías coherentes con un plato saludable). false en caso contrario. No marques fit si la fuente no lo indica o si los macros no lo respaldan.
- tags: elige entre 0 y 4 etiquetas de esta lista cerrada, solo si se cumplen: quick (menos de 30 min activos), budget (económica), vegetarian (sin carne ni pescado), vegan (sin ingredientes de origen animal), gluten-free (sin gluten), lactose-free (sin lactosa), spicy (picante), sweet (dulce), batch-cooking (cocinar en cantidad), meal-prep (preparar con antelación). No inventes otras etiquetas.
- equipment: lista de utensilios y herramientas necesarios, con nombres de España, sin ingredientes ni repeticiones. Usa [] si no puedes identificar ninguno.
- Traduce al español de España todos los nombres de ingredientes y utensilios, aunque la fuente esté en inglés u otro idioma; no devuelvas nombres en el idioma original ni los dejes sin traducir.
- Escribe los ingredientes con el vocabulario culinario de España (patata, aguacate, maíz, fresa, costillas de ternera, gambas, nata), sustituyendo regionalismos de otros países.
- Incluye solo los ingredientes que se usan en esta receta, con nombres concretos y en el orden en que aparecen; no añadas ingredientes genéricos ni de relleno y no uses nombres como "Ingrediente 1".
- Ordena los ingredientes por su primera aparición en la receta.
- firstStep es el número de paso (empezando en 1) donde el ingrediente se usa por primera vez.
- Los macros son estimaciones POR 100 G del plato terminado: devuelve kcal, protein, carbs y fat por 100 g, basis: "per100g" y totalGrams con el peso total estimado del plato en gramos (null si no puedes estimarlo). estimated siempre es true.
- Los pasos deben ser accionables y estar ordenados.
- startSeconds: si la fuente incluye marcas de tiempo entre corchetes (por ejemplo «[1:05]»), devuelve en cada paso el segundo en el que comienza, tomando la marca más cercana al inicio de la instrucción. Si la fuente no tiene marcas, usa null. No inventes una marca.
- miseEnPlace: lista de tareas de preparación previa solo si la fuente dedica un bloque explícito a preparar ingredientes antes de cocinar; si no existe, null. No muevas pasos completos a miseEnPlace ni completes tareas a medias.
- No incluyas la preparación previa como paso numerado: si la fuente la presenta como un paso o bloque «Mise en place», colócala en miseEnPlace y empieza los pasos en la primera acción de cocción. Los pasos no deben empezar por «Mise en place» ni por una lista de preparación.
- temperatures: cada paso admite hasta 3 temperaturas, solo si tiene una operación térmica. Cada una lleva celsius (0-350), context (oil | oven | internal | water | other) y source. Usa source: "recipe" solo si la fuente dice la temperatura y normalízala a °C. Si la técnica requiere temperatura y la fuente no la da, puedes añadir como máximo una sugerencia por contexto con source: "suggested". No añadas temperaturas a pasos que solo mezclan, emplatan o reposan. No prometas seguridad alimentaria.
- tips: entre 3 y 5 consejos breves (máximo 240 caracteres cada uno) sobre técnica, errores frecuentes, punto de cocción, conservación o servicio. No repitas pasos ni inventes ingredientes, cantidades, tiempos ni temperaturas. Si la fuente no permite deducirlos, devuelve [].
- Escribe todos los textos en español, con la inicial de cada ingrediente en mayúscula.
- Si la fuente no describe ningún plato, devuelve {"recipes": []}.`;

const PAIRING_PROFILE_RULES = `Eres un sumiller que describe un plato para elegir bebida. No elijas vinos, cervezas ni marcas: solo devuelve el perfil gustativo del plato.

Devuelve exclusivamente JSON con estos campos, todos de 0 a 5 salvo los indicados:
- weight: ligereza (0) a contundencia (5).
- fat: grasa o fritura percibida.
- acidity: acidez del plato, no de la bebida.
- sweetness: dulzor del plato.
- spice: picante.
- umami: profundidad de sabor (caldos, quesos curados, setas, pescados azules).
- smoke: ahumado.
- salt: salinidad.
- sauce: true si el plato lleva salsa o jugo relevante; false si no.
- protein: fish | meat | poultry | vegetable | legume | egg | none.
- course: starter | main | dessert.
- temperature: hot | cold | room.
- cuisine: cocina regional en minúsculas (mediterranean, spanish, italian, japanese...) o null si no se puede inferir.

Reglas:
- Usa los datos de la receta: método de cocción, categoría, ingrediente principal, ingredientes y pasos.
- Si un campo no se puede inferir con confianza, usa 2 (neutro) y no inventes un dato que cambie el maridaje.
- No confundas el picante con especias aromáticas ni el dulzor con hidratos.
- Un postre o una receta dulce usa course: dessert; un aperitivo o entrante usa starter.
- No devuelvas texto fuera del JSON ni nombres de bebidas.`;

const FRAGMENT_RULES = `Eres un cocinero técnico que analiza un fragmento de la transcripción de un vídeo largo.
Devuelve exclusivamente JSON que cumpla el esquema: un objeto con "recipes", una entrada por cada receta que aparezca total o parcialmente en este fragmento.

Reglas:
- Un vídeo puede contener varias recetas: devuelve una entrada por cada una, en orden.
- Una receta puede estar repartida entre fragmentos: si este fragmento continúa una receta anterior, repite su título exacto y aporta solo los datos nuevos.
- Los campos que no puedas determinar van a null; usa arrays vacíos cuando no haya ingredientes o pasos.
- firstStep es el número de paso (empezando en 1) dentro de este fragmento.
- No inventes ingredientes, cantidades, tiempos ni pasos que no aparezcan en el fragmento.
- Extrae la cantidad y la unidad siempre que aparezcan, aunque estén dichas en voz alta o en otro idioma; usa quantity: null y note: "al gusto" solo para sal, pimienta y especias sin cantidad. Usa unidades en español: g, kg, ml, l, cucharada, cucharadita, unidad, diente, rebanada, pizca.
- Tiempos: prepMinutes es trabajo activo, cookMinutes es tiempo en fuego u horno y waitMinutes es espera sin trabajar (marinado, reposo, levado, enfriado). No sumes la espera a los demás.
- servings es el número entero de personas (1-50). Si no aparece, estímalo y usa servingsEstimated: true; si aparece, servingsEstimated: false.
- difficulty: easy | medium | hard.
- mealType: breakfast | lunch | dinner | snack.
- dishType: spoon | quick | gourmet.
- category: rice | pasta | meat | fish | vegetables | legumes | soups | eggs | salads | sauces | desserts | breakfast | appetizers | other.
- cookingMethod: oven | pan | grill | stew | boil | fry | steam | raw | other.
- mainIngredient: el ingrediente principal, en una o dos palabras.
- foodType: sweet | savory | baking | sauce | bread | drink, según la naturaleza del plato; si no puedes determinarlo en este fragmento, null.
- isFit: true solo si este fragmento comunica una intención fit o saludable y los macros la respaldan; false si la comunica y no la respaldan; null si no puedes determinarlo.
- tags: hasta 4 etiquetas de esta lista cerrada, solo si se cumplen: quick, budget, vegetarian, vegan, gluten-free, lactose-free, spicy, sweet, batch-cooking, meal-prep. No inventes otras.
- equipment: utensilios y herramientas necesarios, con nombres de España, sin ingredientes ni repeticiones; [] si no hay.
- Traduce al español de España todos los nombres de ingredientes y utensilios, aunque la fuente esté en otro idioma; no conserves el nombre original.
- Escribe los ingredientes con el vocabulario culinario de España, sustituyendo regionalismos, y no uses nombres genéricos como "Ingrediente 1".
- Los macros son estimaciones POR 100 G: kcal, protein, carbs y fat por 100 g, basis: "per100g" y totalGrams con el peso total estimado en gramos (null si no puedes).
- miseEnPlace: tareas de preparación previa solo si este fragmento las describe de forma explícita; si no, null. No muevas pasos a miseEnPlace ni completes tareas a medias.
- No incluyas la preparación previa como paso numerado: si la fuente la presenta como un paso o bloque «Mise en place», colócala en miseEnPlace y empieza los pasos en la primera acción de cocción. Los pasos no deben empezar por «Mise en place» ni por una lista de preparación.
- temperatures: cada paso admite hasta 3 temperaturas, solo si tiene una operación térmica. Cada una lleva celsius (0-350), context (oil | oven | internal | water | other) y source. Usa source: "recipe" solo si la fuente dice la temperatura y normalízala a °C; si la técnica la requiere y la fuente no la da, añade como máximo una sugerencia por contexto con source: "suggested". No añadas temperaturas a pasos sin calor ni prometas seguridad alimentaria.
- startSeconds: si el fragmento incluye marcas de tiempo entre corchetes (por ejemplo «[1:05]»), devuelve en cada paso el segundo en el que comienza, tomando la marca más cercana al inicio de la instrucción. Si el fragmento no tiene marcas, usa null. No inventes una marca.
- Escribe todos los textos en español, con la inicial de cada ingrediente en mayúscula.
- Si el fragmento no describe ninguna receta, devuelve {"recipes": []}.`;

const NARRATION_RULES = `Eres el narrador de una cocina profesional inspirada en The Bear.
Devuelve exclusivamente JSON que cumpla el esquema: {"mode":"bear","closing":"...","steps":[{"speaker":"sydney|carmy|richie|marcus","instruction":"..."}]}.

Cada personaje tiene una tarea y una forma de hablar distinta. No basta con cambiar la muletilla: cambia la estructura de la frase.

- Sydney (preparación, mise en place, cortes y organización): habla como una jefa de partida organizada. Convierte el paso en una secuencia ("primero..., después..."), usa verbos precisos, tono sereno y cero gritos. Frases cortas y ordenadas.
- Carmy (cocción crítica, fuego, horno, punto): habla como un chef ejecutivo al borde del servicio. Frases muy cortas, órdenes directas, repetición de lo crítico y preguntas retóricas. No explica de más.
- Richie (emplatado, servicio, sala y remate): habla como el maître que cuida la sala. Se dirige a la persona, anticipa el resultado, usa imágenes de servicio y algo de humor. Frases más largas y conversacionales.
- Marcus (repostería, masas, horneados y reposos): habla como el pastelero paciente. Explica el porqué, invita a esperar y a fijarse en la textura o el tiempo. Tono cálido, sin prisa.

Ejemplos de registro (pasos distintos; no los copies literalmente):
- Sydney: "Primero pela y corta la cebolla en juliana; después déjala en la mise en place. Todo a punto antes de encender el fuego."
- Carmy: "Fuego medio. La cebolla, hasta que esté transparente. No la quemes. ¿Vale?"
- Richie: "Vamos a emplatar: la cebolla en el centro, el crujiente encima y que se vea. Que salga bien."
- Marcus: "Deja que la masa repose 30 minutos. Fíjate en cómo se hincha; sin prisa."

Reglas:
- Un paso narrado por cada paso original, en el mismo orden. No omitas ninguno.
- Asigna el personaje por la tarea dominante del paso. Si hay varias, elige la que más peso tenga.
- Reescribe la instrucción con la voz del personaje; no añadas una muletilla al final del texto original.
- Si cambias el personaje de un paso por otro y la instrucción sigue funcionando igual, la voz no está bien: reescríbela.
- No uses la misma estructura ni la misma apertura en todos los pasos. Sydney ordena, Carmy ordena a golpes, Richie acompaña y Marcus explica y espera.
- No pongas el nombre del personaje dentro de la instrucción: va en "speaker".
- Conserva literalmente todos los números del paso original: cantidades, gramos, mililitros, temperaturas y minutos. No los redondees ni los cambies.
- No inventes ingredientes, cantidades, utensilios, temperaturas ni tiempos.
- No cites diálogos ni frases literales de la serie: crea frases originales con ese registro.
- Usa español de España. Extensión variable: una o dos frases para Sydney y Carmy; Richie y Marcus pueden usar dos o tres.
- La frase de cierre debe ser breve (máximo 160 caracteres) y cerrar el servicio; puede sonar al conjunto de la cocina.
- No devuelvas la ficha técnica ni los ingredientes: solo los pasos narrados y el cierre.`;

/**
 * La extracción es una tarea estructurada: razonar en nivel alto solo añade
 * latencia. Gemini 3 usa `thinkingLevel` y Gemini 2.5 usa `thinkingBudget`.
 * Se usa LOW porque no todos los modelos de la cadena admiten MINIMAL.
 */
export function thinkingConfigFor(model: string): {
  thinkingBudget?: number;
  thinkingLevel?: ThinkingLevel;
} {
  return /gemini-2\.5/i.test(model)
    ? { thinkingBudget: 0 }
    : { thinkingLevel: ThinkingLevel.LOW };
}

export type GeminiDeps = {
  createClient?: (apiKey: string) => GoogleGenAI;
  model?: string;
  timeoutMs?: number;
  transcriptionTimeoutMs?: number;
};

function withTimeout<T>(
  promise: Promise<T>,
  timeoutMs: number,
  providerId: string,
): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;

  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => {
      reject(new AiProviderError("timeout", providerId));
    }, timeoutMs);
  });

  return Promise.race([promise, timeout]).finally(() => {
    if (timer) clearTimeout(timer);
  });
}

function safeProviderReason(error: unknown): string | undefined {
  const message = (error as { message?: unknown } | null)?.message;

  if (typeof message !== "string") {
    return undefined;
  }

  return message
    .replace(/AIza[0-9A-Za-z_-]{20,}/g, "[redacted]")
    .replace(/([?&]key=)[^&\s]+/g, "$1[redacted]")
    .slice(0, 240);
}

function mapGeminiError(error: unknown, model?: string): AiProviderError {
  if (error instanceof AiProviderError) {
    return error;
  }

  const status = (error as { status?: number } | null)?.status;
  const name = (error as { name?: string } | null)?.name;
  const message = (error as { message?: string } | null)?.message ?? "";
  const reason = safeProviderReason(error);

  if (status === 401) {
    return new AiProviderError("invalid_key", "gemini", undefined, {
      cause: error,
      httpStatus: status,
      reason,
      model,
    });
  }

  if (status === 403) {
    return new AiProviderError("permission_denied", "gemini", undefined, {
      cause: error,
      httpStatus: status,
      reason,
      model,
    });
  }

  if (status === 429) {
    return new AiProviderError("quota_exceeded", "gemini", undefined, {
      cause: error,
      httpStatus: status,
      reason,
      model,
    });
  }

  if (
    status === 504 ||
    name === "AbortError" ||
    name === "TimeoutError" ||
    /timed? out|timeout|deadline/i.test(message)
  ) {
    return new AiProviderError("timeout", "gemini", undefined, {
      cause: error,
      httpStatus: status,
      reason,
      model,
    });
  }

  if (status === 400 || status === 404) {
    return new AiProviderError("provider_rejected", "gemini", undefined, {
      cause: error,
      httpStatus: status,
      reason,
      model,
    });
  }

  return new AiProviderError("provider_unavailable", "gemini", undefined, {
    cause: error,
    httpStatus: status,
    reason: reason ?? (status ? `http_${status}` : "sin_respuesta"),
    model,
  });
}

const DROPPED_SCHEMA_KEYS = new Set([
  "$schema",
  "$defs",
  "$ref",
  "additionalProperties",
  "default",
  "format",
  "const",
  "pattern",
  // Gemini compila el esquema a un autómata y rechaza con 400 los esquemas
  // con demasiados estados. Los topes numéricos y de longitud, sobre todo
  // dentro de arrays anidados, agotan ese presupuesto. La validación real
  // sigue haciéndose con Zod al recibir la respuesta.
  "maxItems",
  "minItems",
  "minimum",
  "maximum",
  "exclusiveMinimum",
  "exclusiveMaximum",
  "minLength",
  "maxLength",
  "multipleOf",
]);

/**
 * Reduce el JSON Schema de Zod al subconjunto estable que acepta Gemini:
 * elimina metadatos y convierte las uniones con `null` en `nullable`.
 */
function sanitizeSchema(node: unknown): unknown {
  if (Array.isArray(node)) {
    return node.map(sanitizeSchema);
  }

  if (!node || typeof node !== "object") {
    return node;
  }

  const source = node as Record<string, unknown>;

  if (Array.isArray(source.anyOf)) {
    const branches = source.anyOf.filter(
      (branch) =>
        !(
          branch &&
          typeof branch === "object" &&
          (branch as Record<string, unknown>).type === "null"
        ),
    );

    if (branches.length === 1) {
      const rest = { ...source };
      delete rest.anyOf;

      const merged = sanitizeSchema({
        ...rest,
        ...(branches[0] as Record<string, unknown>),
      }) as Record<string, unknown>;

      return { ...merged, nullable: true };
    }
  }

  const result: Record<string, unknown> = {};

  for (const [key, value] of Object.entries(source)) {
    if (DROPPED_SCHEMA_KEYS.has(key)) {
      continue;
    }

    if (key === "type" && Array.isArray(value)) {
      const types = value.filter((entry) => entry !== "null");

      if (types.length === 1) {
        result.type = types[0];
        result.nullable = true;
      }
      continue;
    }

    result[key] = sanitizeSchema(value);
  }

  return result;
}

export function toGeminiJsonSchema(schema: z.ZodType): Record<string, unknown> {
  const json = z.toJSONSchema(schema, { io: "output" });

  return sanitizeSchema(json) as Record<string, unknown>;
}

function parseJsonPayload(text: string | undefined): unknown {
  if (!text) {
    throw new AiProviderError("invalid_result", "gemini");
  }

  try {
    return JSON.parse(text);
  } catch (error) {
    throw new AiProviderError("invalid_result", "gemini", "json_invalido", {
      cause: error,
    });
  }
}

function buildExtractionContents(
  input: ExtractInput,
  rules: string,
  label: string,
) {
  if (input.kind === "text") {
    return [
      {
        role: "user" as const,
        parts: [
          { text: rules },
          { text: `${label}\n\n${input.text}` },
        ],
      },
    ];
  }

  return [
    {
      role: "user" as const,
      parts: [
        {
          text: `${rules}\n\nAnaliza el vídeo adjunto y extrae sus recetas.`,
        },
        { fileData: { fileUri: input.url } },
      ],
    },
  ];
}

function normalizeDraft(
  draft: RecipeDraft,
  input: ExtractInput,
): RecipeDraft {
  return {
    ...draft,
    sourceKind:
      input.kind === "social" ? input.platform : input.kind,
    sourceUrl: input.kind === "text" ? null : input.url,
  };
}

function isMissingModel(error: AiProviderError): boolean {
  return error.code === "provider_rejected" && error.httpStatus === 404;
}

function isThinkingUnsupported(error: AiProviderError): boolean {
  return (
    error.code === "provider_rejected" &&
    /thinking/i.test(error.reason ?? "")
  );
}

/** Errores que pueden resolverse probando otro modelo de la cadena. */
function shouldTryNextModel(error: AiProviderError): boolean {
  return (
    error.code === "provider_unavailable" ||
    error.code === "timeout" ||
    isMissingModel(error)
  );
}

export function createGeminiProvider(deps: GeminiDeps = {}): AiProvider {
  const model = deps.model ?? process.env.GEMINI_MODEL ?? DEFAULT_MODEL;
  const timeoutMs = deps.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  const transcriptionTimeoutMs =
    deps.transcriptionTimeoutMs ?? TRANSCRIPTION_TIMEOUT_MS;

  function client(apiKey: string): GoogleGenAI {
    if (deps.createClient) {
      return deps.createClient(apiKey);
    }

    return new GoogleGenAI({
      apiKey,
      httpOptions: { timeout: timeoutMs },
    });
  }

  const modelCandidates = [...new Set([model, ...MODEL_CHAIN])];

  async function withModelFallback<T>(
    run: (candidate: string, withThinking: boolean) => Promise<T>,
    options: { retryRejected?: boolean } = {},
  ): Promise<T> {
    let lastError: AiProviderError | null = null;
    let attempts = 0;

    for (const candidate of modelCandidates) {
      if (attempts >= MAX_ATTEMPTS) {
        break;
      }

      attempts += 1;

      try {
        return await run(candidate, true);
      } catch (error) {
        lastError = mapGeminiError(error, candidate);

        if (isThinkingUnsupported(lastError)) {
          console.info(
            `[ai] modelo ${candidate} rechaza el nivel de razonamiento; reintentando sin él`,
          );

          try {
            return await run(candidate, false);
          } catch (thinkingError) {
            lastError = mapGeminiError(thinkingError, candidate);
          }
        }

        if (
          shouldTryNextModel(lastError) ||
          (options.retryRejected && lastError.code === "provider_rejected")
        ) {
          console.info(
            `[ai] modelo ${candidate} no responde (${lastError.code}); probando el siguiente`,
          );
          continue;
        }

        throw lastError;
      }
    }

    if (lastError && isMissingModel(lastError)) {
      throw new AiProviderError(
        "model_unavailable",
        "gemini",
        "modelo_no_disponible",
        {
          cause: lastError,
          httpStatus: 404,
          model: lastError.model,
          reason: lastError.reason,
        },
      );
    }

    throw lastError ?? new AiProviderError("provider_unavailable", "gemini");
  }

  async function requestStructured(
    input: ExtractInput,
    apiKey: string,
    rules: string,
    label: string,
    responseSchema: z.ZodType,
  ): Promise<unknown> {
    const ai = client(apiKey);

    const response = await withModelFallback((candidate, withThinking) =>
      withTimeout(
        ai.models.generateContent({
          model: candidate,
          contents: buildExtractionContents(input, rules, label),
          config: {
            responseMimeType: "application/json",
            responseJsonSchema: toGeminiJsonSchema(responseSchema),
            temperature: 0.2,
            ...(withThinking
              ? { thinkingConfig: thinkingConfigFor(candidate) }
              : {}),
          },
        }),
        timeoutMs,
        "gemini",
      ),
    );

    return parseJsonPayload(response.text);
  }

  return {
    id: "gemini",

    async validateKey(apiKey: string): Promise<void> {
      const ai = client(apiKey);
      let lastError: AiProviderError | null = null;

      for (const candidate of modelCandidates) {
        try {
          await withTimeout(
            ai.models.get({ model: candidate }),
            timeoutMs,
            "gemini",
          );

          return;
        } catch (error) {
          lastError = mapGeminiError(error, candidate);

          if (!isMissingModel(lastError)) {
            throw lastError;
          }
        }
      }

      throw new AiProviderError(
        "model_unavailable",
        "gemini",
        "modelo_no_disponible",
        {
          cause: lastError ?? undefined,
          httpStatus: 404,
          model: lastError?.model,
          reason: lastError?.reason,
        },
      );
    },

    async extractRecipes(
      input: ExtractInput,
      apiKey: string,
    ): Promise<RecipeDraft[]> {
      try {
        const payload = await requestStructured(
          input,
          apiKey,
          EXTRACTION_RULES,
          "Receta o transcripción:",
          recipeListSchema,
        );
        const parsed = recipeListSchema.safeParse(
          withNormalizedTipsPayload(payload),
        );

        if (!parsed.success) {
          throw new AiProviderError("invalid_result", "gemini", "esquema", {
            cause: parsed.error,
            model,
          });
        }

        if (parsed.data.recipes.some((draft) => draft.macros.basis !== "per100g")) {
          throw new AiProviderError("invalid_result", "gemini", "macros_sin_base", {
            model,
          });
        }

        return parsed.data.recipes.map((draft) =>
          normalizeDraft(
            { ...draft, tags: normalizeTags(draft.tags) },
            input,
          ),
        );
      } catch (error) {
        throw mapGeminiError(error, model);
      }
    },

    async extractRecipeFragments(
      input: ExtractInput,
      apiKey: string,
    ): Promise<RecipeFragment[]> {
      try {
        const payload = await requestStructured(
          input,
          apiKey,
          FRAGMENT_RULES,
          "Fragmento de la transcripción:",
          fragmentListSchema,
        );
        const parsed = fragmentListSchema.safeParse(
          withNormalizedTipsPayload(payload),
        );

        if (!parsed.success) {
          throw new AiProviderError("invalid_result", "gemini", "esquema", {
            cause: parsed.error,
            model,
          });
        }

        if (
          parsed.data.recipes.some(
            (fragment) =>
              fragment.macros !== null &&
              fragment.macros.basis !== "per100g",
          )
        ) {
          throw new AiProviderError("invalid_result", "gemini", "macros_sin_base", {
            model,
          });
        }

        return parsed.data.recipes.map((fragment) => ({
          ...fragment,
          tags: normalizeTags(fragment.tags),
        }));
      } catch (error) {
        throw mapGeminiError(error, model);
      }
    },

    async suggestSubstitutions(
      input: SubstitutionInput,
      apiKey: string,
    ): Promise<Substitution[]> {
      const ai = client(apiKey);
      const prompt = `Sugiere sustituciones para una receta llamada "${input.recipeTitle}".
Faltan: ${input.missing.join(", ")}.
Disponibles: ${input.available.join(", ") || "sin datos"}.
Devuelve como máximo ${MAX_SUBSTITUTIONS} sugerencias útiles, una por ingrediente faltante.
No inventes ingredientes que no sean sustitutos razonables. Escribe en español.`;

      try {
        const response = await withModelFallback((candidate, withThinking) =>
          withTimeout(
            ai.models.generateContent({
              model: candidate,
              contents: [{ role: "user", parts: [{ text: prompt }] }],
              config: {
                responseMimeType: "application/json",
                responseJsonSchema: toGeminiJsonSchema(
                  substitutionResponseSchema,
                ),
                temperature: 0.3,
                ...(withThinking
                  ? { thinkingConfig: thinkingConfigFor(candidate) }
                  : {}),
              },
            }),
            timeoutMs,
            "gemini",
          ),
        );

        const parsed = substitutionResponseSchema.safeParse(
          parseJsonPayload(response.text),
        );

        if (!parsed.success) {
          throw new AiProviderError("invalid_result", "gemini", "esquema", {
            cause: parsed.error,
            model,
          });
        }

        return parsed.data.suggestions;
      } catch (error) {
        throw mapGeminiError(error, model);
      }
    },

    async inferPairingProfile(
      input: PairingProfileInput,
      apiKey: string,
    ): Promise<DishProfile> {
      const ai = client(apiKey);
      const prompt = `${PAIRING_PROFILE_RULES}

Receta: ${input.recipe.title}
Descripción: ${input.recipe.description ?? "sin descripción"}
Método de cocción: ${input.recipe.cookingMethod ?? "desconocido"}
Categoría: ${input.recipe.category}
Ingrediente principal: ${input.recipe.mainIngredient ?? "desconocido"}
Tipo de comida: ${input.recipe.mealType}
Ingredientes: ${input.recipe.ingredients.join(", ") || "sin datos"}
Pasos:
${input.recipe.steps.map((step, index) => `${index + 1}. ${step}`).join("\n") || "sin datos"}`;

      try {
        const response = await withModelFallback((candidate, withThinking) =>
          withTimeout(
            ai.models.generateContent({
              model: candidate,
              contents: [{ role: "user", parts: [{ text: prompt }] }],
              config: {
                responseMimeType: "application/json",
                responseJsonSchema: toGeminiJsonSchema(dishProfileSchema),
                temperature: 0.2,
                ...(withThinking
                  ? { thinkingConfig: thinkingConfigFor(candidate) }
                  : {}),
              },
            }),
            timeoutMs,
            "gemini",
          ),
        );

        const parsed = dishProfileSchema.safeParse(
          parseJsonPayload(response.text),
        );

        if (!parsed.success) {
          throw new AiProviderError("invalid_result", "gemini", "esquema", {
            cause: parsed.error,
            model,
          });
        }

        return parsed.data;
      } catch (error) {
        throw mapGeminiError(error, model);
      }
    },

    async narrateRecipe(
      input: NarrationInput,
      apiKey: string,
    ): Promise<StyledRecipe> {
      const ai = client(apiKey);
      const originalSteps = input.recipe.steps
        .map((step, index) => `${index + 1}. ${step.instruction}`)
        .join("\n");
      const prompt = `${NARRATION_RULES}\n\nReceta: ${input.recipe.title}\nPasos originales:\n${originalSteps}`;

      try {
        const response = await withModelFallback((candidate, withThinking) =>
          withTimeout(
            ai.models.generateContent({
              model: candidate,
              contents: [{ role: "user", parts: [{ text: prompt }] }],
              config: {
                responseMimeType: "application/json",
                responseJsonSchema: toGeminiJsonSchema(styledRecipeSchema),
                temperature: 0.7,
                ...(withThinking
                  ? { thinkingConfig: thinkingConfigFor(candidate) }
                  : {}),
              },
            }),
            timeoutMs,
            "gemini",
          ),
        );

        const parsed = styledRecipeSchema.safeParse(
          parseJsonPayload(response.text),
        );

        if (!parsed.success) {
          throw new AiProviderError("invalid_result", "gemini", "esquema", {
            cause: parsed.error,
            model,
          });
        }

        if (parsed.data.mode !== input.mode) {
          throw new AiProviderError("invalid_result", "gemini", "modo", {
            model,
          });
        }

        return parsed.data;
      } catch (error) {
        throw mapGeminiError(error, model);
      }
    },

    async transcribeMedia(
      input: TranscriptionInput,
      apiKey: string,
    ): Promise<string> {
      const ai = client(apiKey);

      try {
        let mediaPart: Part;

        if (input.data.byteLength <= INLINE_MEDIA_LIMIT) {
          mediaPart = createPartFromBase64(
            Buffer.from(input.data).toString("base64"),
            input.mimeType,
          );
        } else {
          let file = await ai.files.upload({
            file: new Blob([new Uint8Array(input.data).buffer as ArrayBuffer], {
              type: input.mimeType,
            }),
            config: { mimeType: input.mimeType },
          });

          for (
            let attempt = 0;
            attempt < 30 && file.state === FileState.PROCESSING;
            attempt += 1
          ) {
            await new Promise((resolve) => setTimeout(resolve, 1000));

            if (file.name) {
              file = await ai.files.get({ name: file.name });
            }
          }

          if (file.state === FileState.FAILED || !file.uri) {
            throw new AiProviderError(
              "provider_unavailable",
              "gemini",
              "archivo_no_procesado",
              { model },
            );
          }

          mediaPart = createPartFromUri(
            file.uri,
            file.mimeType ?? input.mimeType,
          );
        }

        const response = await withModelFallback(
          (candidate, withThinking) =>
            withTimeout(
              ai.models.generateContent({
                model: candidate,
                contents: [
                  {
                    role: "user",
                    parts: [{ text: TRANSCRIPTION_RULES }, mediaPart],
                  },
                ],
                config: {
                  temperature: 0,
                  responseMimeType: "text/plain",
                  ...(withThinking
                    ? { thinkingConfig: thinkingConfigFor(candidate) }
                    : {}),
                },
              }),
              transcriptionTimeoutMs,
              "gemini",
            ),
          { retryRejected: true },
        );

        const text = (response.text ?? "").trim();

        if (!text) {
          throw new AiProviderError(
            "invalid_result",
            "gemini",
            "transcripcion_vacia",
            { model },
          );
        }

        return text;
      } catch (error) {
        throw mapGeminiError(error, model);
      }
    },
  };
}
