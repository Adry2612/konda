import type { GoogleGenAI } from "@google/genai";
import { describe, expect, it, vi } from "vitest";
import { AiProviderError } from "@/lib/ai/errors";
import {
  createGeminiProvider,
  thinkingConfigFor,
  toGeminiJsonSchema,
} from "@/lib/ai/gemini";
import { recipeDraftSchema, recipeListSchema } from "@/lib/schemas/recipe";

const draft = {
  title: "Ramen de miso",
  description: "Caldo profundo.",
  prepMinutes: 20,
  cookMinutes: 35,
  waitMinutes: null,
  servings: 4,
  servingsEstimated: false,
  difficulty: "medium",
  mealType: "dinner",
  dishType: "spoon",
  foodType: "savory",
  isFit: false,
  category: "soups",
  cookingMethod: "stew",
  mainIngredient: "Miso",
  ingredients: [
    {
      name: "Miso",
      quantity: 2,
      unit: "cucharadas",
      note: null,
      firstStep: 1,
    },
  ],
  steps: [
    {
      instruction: "Calienta el caldo.",
      durationSeconds: 600,
      startSeconds: null,
      temperatures: [],
    },
  ],
  miseEnPlace: null,
  macros: {
    kcal: 120,
    protein: 6,
    carbs: 10,
    fat: 4,
    estimated: true,
    basis: "per100g",
    totalGrams: 1200,
  },
  sourceUrl: null,
  sourceKind: "text",
};

const payload = { recipes: [draft] };

function fakeClient(options: {
  get?: ReturnType<typeof vi.fn>;
  generateContent?: ReturnType<typeof vi.fn>;
}) {
  return {
    models: {
      get: options.get ?? vi.fn(),
      generateContent: options.generateContent ?? vi.fn(),
    },
  } as unknown as GoogleGenAI;
}

describe("configuración de razonamiento", () => {
  it("usa un nivel bajo con los modelos Gemini 3 y el alias", () => {
    expect(thinkingConfigFor("gemini-flash-latest")).toEqual({
      thinkingLevel: "LOW",
    });
    expect(thinkingConfigFor("gemini-3.6-flash")).toEqual({
      thinkingLevel: "LOW",
    });
  });

  it("desactiva el razonamiento en Gemini 2.5", () => {
    expect(thinkingConfigFor("gemini-2.5-flash")).toEqual({
      thinkingBudget: 0,
    });
  });
});

describe("cadena de modelos", () => {
  it("empieza por el modelo lite estable", async () => {
    const generateContent = vi
      .fn()
      .mockResolvedValue({ text: JSON.stringify(payload) });
    const provider = createGeminiProvider({
      createClient: () => fakeClient({ generateContent }),
    });

    await provider.extractRecipes({ kind: "text", text: "Receta" }, "clave");

    expect(generateContent.mock.calls[0][0]).toMatchObject({
      model: "gemini-3.5-flash-lite",
    });
  });

  it("pasa al siguiente modelo cuando el configurado fue retirado", async () => {
    const generateContent = vi
      .fn()
      .mockRejectedValueOnce({ status: 404 })
      .mockResolvedValueOnce({ text: JSON.stringify(payload) });
    const provider = createGeminiProvider({
      createClient: () => fakeClient({ generateContent }),
      model: "gemini-retirado",
    });

    const [draft] = await provider.extractRecipes(
      { kind: "text", text: "Receta" },
      "clave",
    );

    expect(draft.title).toBe("Ramen de miso");
    expect(generateContent).toHaveBeenCalledTimes(2);
    expect(generateContent.mock.calls[1][0]).toMatchObject({
      model: "gemini-3.5-flash-lite",
    });
  });

  it("devuelve model_unavailable si ningún modelo existe", async () => {
    const generateContent = vi.fn().mockRejectedValue({ status: 404 });
    const provider = createGeminiProvider({
      createClient: () => fakeClient({ generateContent }),
      model: "gemini-retirado",
    });

    await expect(
      provider.extractRecipes({ kind: "text", text: "Receta" }, "clave"),
    ).rejects.toMatchObject({ code: "model_unavailable" });
    expect(generateContent).toHaveBeenCalledTimes(3);
  });

  it("pasa al siguiente modelo cuando el servicio está saturado", async () => {
    const generateContent = vi
      .fn()
      .mockRejectedValueOnce({ status: 503 })
      .mockResolvedValueOnce({ text: JSON.stringify(payload) });
    const provider = createGeminiProvider({
      createClient: () => fakeClient({ generateContent }),
    });

    const [draft] = await provider.extractRecipes(
      { kind: "text", text: "Receta" },
      "clave",
    );

    expect(draft.title).toBe("Ramen de miso");
    expect(generateContent).toHaveBeenCalledTimes(2);
    expect(generateContent.mock.calls[1][0]).toMatchObject({
      model: "gemini-3.1-flash-lite",
    });
  });

  it("pasa al siguiente modelo cuando se agota el tiempo", async () => {
    const generateContent = vi
      .fn()
      .mockImplementationOnce(() => new Promise(() => undefined))
      .mockResolvedValueOnce({ text: JSON.stringify(payload) });
    const provider = createGeminiProvider({
      createClient: () => fakeClient({ generateContent }),
      timeoutMs: 20,
    });

    const [draft] = await provider.extractRecipes(
      { kind: "text", text: "Receta" },
      "clave",
    );

    expect(draft.title).toBe("Ramen de miso");
    expect(generateContent).toHaveBeenCalledTimes(2);
    expect(generateContent.mock.calls[1][0]).toMatchObject({
      model: "gemini-3.1-flash-lite",
    });
  });

  it("detiene la cadena ante una clave inválida", async () => {
    const generateContent = vi.fn().mockRejectedValue({ status: 401 });
    const provider = createGeminiProvider({
      createClient: () => fakeClient({ generateContent }),
    });

    await expect(
      provider.extractRecipes({ kind: "text", text: "Receta" }, "clave"),
    ).rejects.toMatchObject({ code: "invalid_key" });
    expect(generateContent).toHaveBeenCalledTimes(1);
  });

  it("detiene la cadena ante un resultado fuera de esquema", async () => {
    const generateContent = vi.fn().mockResolvedValue({ text: "no es json" });
    const provider = createGeminiProvider({
      createClient: () => fakeClient({ generateContent }),
    });

    await expect(
      provider.extractRecipes({ kind: "text", text: "Receta" }, "clave"),
    ).rejects.toMatchObject({ code: "invalid_result" });
    expect(generateContent).toHaveBeenCalledTimes(1);
  });

  it("envía el nivel de razonamiento en la petición", async () => {
    const generateContent = vi
      .fn()
      .mockResolvedValue({ text: JSON.stringify(payload) });
    const provider = createGeminiProvider({
      createClient: () => fakeClient({ generateContent }),
    });

    await provider.extractRecipes({ kind: "text", text: "Receta" }, "clave");

    expect(generateContent.mock.calls[0][0]).toMatchObject({
      config: { thinkingConfig: { thinkingLevel: "LOW" } },
    });
  });

  it("reintenta sin configuración de razonamiento si el modelo la rechaza", async () => {
    const generateContent = vi
      .fn()
      .mockRejectedValueOnce({
        status: 400,
        message:
          "Thinking level LOW is not supported for this model. Please retry with other thinking level.",
      })
      .mockResolvedValueOnce({ text: JSON.stringify(payload) });
    const provider = createGeminiProvider({
      createClient: () => fakeClient({ generateContent }),
    });

    const [draft] = await provider.extractRecipes(
      { kind: "text", text: "Receta" },
      "clave",
    );

    expect(draft.title).toBe("Ramen de miso");
    expect(generateContent).toHaveBeenCalledTimes(2);
    expect(generateContent.mock.calls[1][0].config).not.toHaveProperty(
      "thinkingConfig",
    );
  });

  it("incluye modelo y motivo cuando todos los modelos están saturados", async () => {
    const generateContent = vi.fn().mockRejectedValue({ status: 503 });
    const provider = createGeminiProvider({
      createClient: () => fakeClient({ generateContent }),
    });

    await expect(
      provider.extractRecipes({ kind: "text", text: "Receta" }, "clave"),
    ).rejects.toMatchObject({
      code: "provider_unavailable",
      model: "gemini-3.6-flash",
      reason: "http_503",
    });
    expect(generateContent).toHaveBeenCalledTimes(3);
  });
});

describe("proveedor Gemini", () => {
  it("valida la clave consultando el modelo, sin generar contenido", async () => {
    const get = vi.fn().mockResolvedValue({ name: "models/test" });
    const provider = createGeminiProvider({
      createClient: () => fakeClient({ get }),
      model: "test",
    });

    await provider.validateKey("clave");

    expect(get).toHaveBeenCalledWith({ model: "test" });
  });

  it("valida contra la cadena si el modelo configurado no existe", async () => {
    const get = vi
      .fn()
      .mockRejectedValueOnce({ status: 404 })
      .mockResolvedValueOnce({ name: "models/ok" });
    const provider = createGeminiProvider({
      createClient: () => fakeClient({ get }),
      model: "gemini-retirado",
    });

    await provider.validateKey("clave");

    expect(get).toHaveBeenCalledTimes(2);
    expect(get.mock.calls[1][0]).toEqual({ model: "gemini-3.5-flash-lite" });
  });

  it("traduce una clave rechazada a invalid_key", async () => {
    const get = vi.fn().mockRejectedValue({ status: 401 });
    const provider = createGeminiProvider({
      createClient: () => fakeClient({ get }),
    });

    await expect(provider.validateKey("mala")).rejects.toMatchObject({
      code: "invalid_key",
    });
  });

  it("distingue un 403 de permiso de una clave inválida", async () => {
    const generateContent = vi.fn().mockRejectedValue({ status: 403 });
    const provider = createGeminiProvider({
      createClient: () => fakeClient({ generateContent }),
    });

    await expect(
      provider.extractRecipes({ kind: "text", text: "Receta" }, "clave"),
    ).rejects.toMatchObject({ code: "permission_denied" });
  });

  it("traduce una petición rechazada a provider_rejected", async () => {
    const generateContent = vi.fn().mockRejectedValue({ status: 400 });
    const provider = createGeminiProvider({
      createClient: () => fakeClient({ generateContent }),
    });

    await expect(
      provider.extractRecipes({ kind: "text", text: "Receta" }, "clave"),
    ).rejects.toMatchObject({ code: "provider_rejected" });
  });

  it("traduce la cuota agotada a quota_exceeded", async () => {
    const get = vi.fn().mockRejectedValue({ status: 429 });
    const provider = createGeminiProvider({
      createClient: () => fakeClient({ get }),
    });

    await expect(provider.validateKey("sin-cuota")).rejects.toMatchObject({
      code: "quota_exceeded",
    });
  });

  it("extrae una receta válida y fija el origen real", async () => {
    const generateContent = vi
      .fn()
      .mockResolvedValue({ text: JSON.stringify(payload) });
    const provider = createGeminiProvider({
      createClient: () => fakeClient({ generateContent }),
    });

    const [draft] = await provider.extractRecipes(
      { kind: "youtube", url: "https://youtu.be/abc123" },
      "clave",
    );

    expect(draft.title).toBe("Ramen de miso");
    expect(draft.sourceKind).toBe("youtube");
    expect(draft.sourceUrl).toBe("https://youtu.be/abc123");
  });

  it("rechaza una respuesta que no es JSON", async () => {
    const generateContent = vi.fn().mockResolvedValue({ text: "no es json" });
    const provider = createGeminiProvider({
      createClient: () => fakeClient({ generateContent }),
    });

    await expect(
      provider.extractRecipes({ kind: "text", text: "Receta" }, "clave"),
    ).rejects.toMatchObject({ code: "invalid_result" });
  });

  it("rechaza un JSON que no cumple el esquema", async () => {
    const generateContent = vi
      .fn()
      .mockResolvedValue({
        text: JSON.stringify({ recipes: [{ ...draft, steps: [] }] }),
      });
    const provider = createGeminiProvider({
      createClient: () => fakeClient({ generateContent }),
    });

    await expect(
      provider.extractRecipes({ kind: "text", text: "Receta" }, "clave"),
    ).rejects.toMatchObject({ code: "invalid_result" });
  });

  it("convierte una respuesta que nunca llega en timeout", async () => {
    const generateContent = vi.fn(
      () => new Promise(() => undefined),
    );
    const provider = createGeminiProvider({
      createClient: () => fakeClient({ generateContent }),
      timeoutMs: 20,
    });

    const result = provider.extractRecipes(
      { kind: "text", text: "Receta" },
      "clave",
    );

    await expect(result).rejects.toBeInstanceOf(AiProviderError);
    await expect(result).rejects.toMatchObject({ code: "timeout" });
  });

  it("devuelve varias recetas de una misma fuente", async () => {
    const second = { ...draft, title: "Ensalada de miso" };
    const generateContent = vi.fn().mockResolvedValue({
      text: JSON.stringify({ recipes: [draft, second] }),
    });
    const provider = createGeminiProvider({
      createClient: () => fakeClient({ generateContent }),
    });

    const recipes = await provider.extractRecipes(
      { kind: "text", text: "Dos recetas" },
      "clave",
    );

    expect(recipes.map((recipe) => recipe.title)).toEqual([
      "Ramen de miso",
      "Ensalada de miso",
    ]);
  });

  it("extrae fragmentos parciales para vídeos largos", async () => {
    const generateContent = vi.fn().mockResolvedValue({
      text: JSON.stringify({
        recipes: [
          {
            title: "Ramen de miso",
            description: null,
            prepMinutes: null,
            cookMinutes: null,
            waitMinutes: null,
            servings: null,
            servingsEstimated: null,
            difficulty: null,
            mealType: null,
            dishType: null,
            foodType: null,
            isFit: null,
            category: null,
            cookingMethod: null,
            mainIngredient: null,
            ingredients: [],
            steps: [],
            macros: null,
          },
        ],
      }),
    });
    const provider = createGeminiProvider({
      createClient: () => fakeClient({ generateContent }),
    });

    const fragments = await provider.extractRecipeFragments(
      { kind: "text", text: "Fragmento del vídeo" },
      "clave",
    );

    expect(fragments).toHaveLength(1);
    expect(fragments[0].title).toBe("Ramen de miso");
  });

  it("descarta las etiquetas fuera del vocabulario curado", async () => {
    const generateContent = vi.fn().mockResolvedValue({
      text: JSON.stringify({
        recipes: [{ ...draft, tags: ["quick", "cena", "vegetarian"] }],
      }),
    });
    const provider = createGeminiProvider({
      createClient: () => fakeClient({ generateContent }),
    });

    const [recipe] = await provider.extractRecipes(
      { kind: "text", text: "Receta" },
      "clave",
    );

    expect(recipe.tags).toEqual(["quick", "vegetarian"]);
  });

  it("envía mise y temperaturas en el esquema de Gemini", () => {
    const schema = toGeminiJsonSchema(recipeDraftSchema);
    const properties = schema.properties as Record<
      string,
      Record<string, unknown>
    >;
    const steps = properties.steps as Record<string, unknown>;
    const stepItems = steps.items as Record<string, unknown>;
    const stepProperties = stepItems.properties as Record<
      string,
      Record<string, unknown>
    >;

    expect(properties).toHaveProperty("miseEnPlace");
    expect(properties.miseEnPlace.nullable).toBe(true);
    expect(stepProperties).toHaveProperty("temperatures");

    const temperatureItems = (
      stepProperties.temperatures as Record<string, unknown>
    ).items as Record<string, unknown>;
    const temperatureProperties = temperatureItems.properties as Record<
      string,
      Record<string, unknown>
    >;

    expect(temperatureProperties).toHaveProperty("celsius");
    expect(temperatureProperties).toHaveProperty("context");
    expect(temperatureProperties).toHaveProperty("source");
  });

  it("conserva mise y temperaturas de la respuesta del proveedor", async () => {
    const generateContent = vi.fn().mockResolvedValue({
      text: JSON.stringify({
        recipes: [
          {
            ...draft,
            miseEnPlace: ["Pela la cebolla"],
            steps: [
              {
                instruction: "Fríe la cebolla.",
                durationSeconds: 300,
                temperatures: [
                  { celsius: 180, context: "oil", source: "recipe" },
                  { celsius: 75, context: "internal", source: "suggested" },
                ],
              },
            ],
          },
        ],
      }),
    });
    const provider = createGeminiProvider({
      createClient: () => fakeClient({ generateContent }),
    });

    const [recipe] = await provider.extractRecipes(
      { kind: "text", text: "Receta" },
      "clave",
    );

    expect(recipe.miseEnPlace).toEqual(["Pela la cebolla"]);
    expect(recipe.steps[0].temperatures).toEqual([
      { celsius: 180, context: "oil", source: "recipe" },
      { celsius: 75, context: "internal", source: "suggested" },
    ]);
  });

  it("rechaza una temperatura fuera de rango", async () => {
    const generateContent = vi.fn().mockResolvedValue({
      text: JSON.stringify({
        recipes: [
          {
            ...draft,
            steps: [
              {
                instruction: "Fríe la cebolla.",
                durationSeconds: null,
                temperatures: [
                  { celsius: 500, context: "oil", source: "recipe" },
                ],
              },
            ],
          },
        ],
      }),
    });
    const provider = createGeminiProvider({
      createClient: () => fakeClient({ generateContent }),
    });

    await expect(
      provider.extractRecipes({ kind: "text", text: "Receta" }, "clave"),
    ).rejects.toMatchObject({ code: "invalid_result" });
  });

  it("incluye las reglas de mise y temperaturas en el prompt", async () => {
    const generateContent = vi
      .fn()
      .mockResolvedValue({ text: JSON.stringify(payload) });
    const provider = createGeminiProvider({
      createClient: () => fakeClient({ generateContent }),
    });

    await provider.extractRecipes({ kind: "text", text: "Receta" }, "clave");

    const prompt = String(
      generateContent.mock.calls[0][0].contents[0].parts[0].text,
    );

    expect(prompt).toContain("miseEnPlace");
    expect(prompt).toContain("temperatures");
    expect(prompt).toContain("source: \"suggested\"");
    expect(prompt).toContain("No añadas temperaturas a pasos");
  });

  it("envía un esquema JSON compatible con Gemini", () => {
    const schema = toGeminiJsonSchema(recipeDraftSchema);
    const serialized = JSON.stringify(schema);

    expect(schema).not.toHaveProperty("$schema");
    expect(schema).toHaveProperty("properties.title");
    expect(schema).toHaveProperty("required");
    expect(serialized).not.toContain("anyOf");
    expect(serialized).not.toContain('"const"');
    expect(serialized).not.toContain('"format"');
    expect(serialized).not.toContain('"default"');
    expect(serialized).not.toContain('"maxItems"');
    expect(serialized).not.toContain('"minItems"');
    expect(serialized).not.toContain('"maximum"');
    expect(serialized).not.toContain('"minimum"');
    expect(serialized).not.toContain('"maxLength"');

    const properties = schema.properties as Record<string, Record<string, unknown>>;
    const listSchema = toGeminiJsonSchema(recipeListSchema);
    expect(listSchema).toHaveProperty("properties.recipes");

    expect(properties.sourceUrl.nullable).toBe(true);
    expect(properties.macros.nullable).toBeUndefined();
    expect(
      (properties.macros.properties as Record<string, Record<string, unknown>>)
        .estimated.type,
    ).toBe("boolean");
  });

  it("sugiere sustituciones revisables", async () => {
    const generateContent = vi.fn().mockResolvedValue({
      text: JSON.stringify({
        suggestions: [
          {
            ingredient: "mantequilla",
            substitute: "aceite de oliva",
            reason: "Grasa equivalente para saltear",
          },
        ],
      }),
    });
    const provider = createGeminiProvider({
      createClient: () => fakeClient({ generateContent }),
    });

    const suggestions = await provider.suggestSubstitutions(
      {
        recipeTitle: "Tortilla",
        missing: ["mantequilla"],
        available: ["aceite de oliva"],
      },
      "clave",
    );

    expect(suggestions).toHaveLength(1);
    expect(suggestions[0].substitute).toBe("aceite de oliva");
  });

  it("narra los pasos con los personajes del modo", async () => {
    const generateContent = vi.fn().mockResolvedValue({
      text: JSON.stringify({
        mode: "bear",
        closing: "¡Servicio!",
        steps: [
          {
            speaker: "carmy",
            instruction: "Calienta el caldo, fuego alto. Vamos.",
          },
        ],
      }),
    });
    const provider = createGeminiProvider({
      createClient: () => fakeClient({ generateContent }),
    });

    const styled = await provider.narrateRecipe(
      { recipe: draft, mode: "bear" },
      "clave",
    );

    expect(styled).toMatchObject({
      mode: "bear",
      closing: "¡Servicio!",
      steps: [{ speaker: "carmy" }],
    });

    const prompt = String(
      generateContent.mock.calls[0][0].contents[0].parts[0].text,
    );

    expect(prompt).toContain("Sydney");
    expect(prompt).toContain("Carmy");
    expect(prompt).toContain("jefa de partida organizada");
    expect(prompt).toContain("chef ejecutivo al borde del servicio");
    expect(prompt).toContain("maître que cuida la sala");
    expect(prompt).toContain("pastelero paciente");
    expect(prompt).toContain("No basta con cambiar la muletilla");
    expect(prompt).toContain("Si cambias el personaje");
    expect(prompt).toContain("No uses la misma estructura");
    expect(prompt).toContain("Primero pela y corta la cebolla");
    expect(prompt).toContain("Vamos a emplatar");
    expect(prompt).toContain("Deja que la masa repose 30 minutos");
    expect(prompt).toContain("Conserva literalmente todos los números");
    expect(generateContent.mock.calls[0][0].config).toMatchObject({
      responseMimeType: "application/json",
    });
  });

  it("rechaza una narración que no es JSON", async () => {
    const generateContent = vi
      .fn()
      .mockResolvedValue({ text: "no es json" });
    const provider = createGeminiProvider({
      createClient: () => fakeClient({ generateContent }),
    });

    await expect(
      provider.narrateRecipe({ recipe: draft, mode: "bear" }, "clave"),
    ).rejects.toMatchObject({ code: "invalid_result" });
  });

  it("rechaza una narración con un personaje desconocido", async () => {
    const generateContent = vi.fn().mockResolvedValue({
      text: JSON.stringify({
        mode: "bear",
        closing: "¡Servicio!",
        steps: [{ speaker: "michael", instruction: "Calienta el caldo." }],
      }),
    });
    const provider = createGeminiProvider({
      createClient: () => fakeClient({ generateContent }),
    });

    await expect(
      provider.narrateRecipe({ recipe: draft, mode: "bear" }, "clave"),
    ).rejects.toMatchObject({ code: "invalid_result" });
  });

  it("convierte una narración que nunca llega en timeout", async () => {
    const generateContent = vi.fn(() => new Promise(() => undefined));
    const provider = createGeminiProvider({
      createClient: () => fakeClient({ generateContent }),
      timeoutMs: 20,
    });

    await expect(
      provider.narrateRecipe({ recipe: draft, mode: "bear" }, "clave"),
    ).rejects.toMatchObject({ code: "timeout" });
  });

  it("transcribe un audio pequeño con Gemini", async () => {
    const generateContent = vi
      .fn()
      .mockResolvedValue({ text: "Transcripción con 300 g de cereales." });
    const provider = createGeminiProvider({
      createClient: () => fakeClient({ generateContent }),
    });

    const text = await provider.transcribeMedia(
      { data: new Uint8Array([1, 2, 3]), mimeType: "audio/mp4" },
      "clave",
    );

    expect(text).toBe("Transcripción con 300 g de cereales.");
    const request = generateContent.mock.calls[0][0];
    expect(request.contents[0].parts[0].text).toContain(
      "transcriptor literal",
    );
    expect(request.contents[0].parts[1]).toMatchObject({
      inlineData: { mimeType: "audio/mp4" },
    });
    expect(request.config).toMatchObject({
      responseMimeType: "text/plain",
      temperature: 0,
    });
  });

  it("rechaza una transcripción vacía", async () => {
    const generateContent = vi.fn().mockResolvedValue({ text: "   " });
    const provider = createGeminiProvider({
      createClient: () => fakeClient({ generateContent }),
    });

    await expect(
      provider.transcribeMedia(
        { data: new Uint8Array([1]), mimeType: "audio/mp4" },
        "clave",
      ),
    ).rejects.toMatchObject({ code: "invalid_result" });
  });

  it("convierte una transcripción que nunca llega en timeout", async () => {
    const generateContent = vi.fn(() => new Promise(() => undefined));
    const provider = createGeminiProvider({
      createClient: () => fakeClient({ generateContent }),
      transcriptionTimeoutMs: 20,
    });

    await expect(
      provider.transcribeMedia(
        { data: new Uint8Array([1]), mimeType: "audio/mp4" },
        "clave",
      ),
    ).rejects.toMatchObject({ code: "timeout" });
  });

  it("prueba otro modelo si el primero rechaza el audio", async () => {
    const generateContent = vi
      .fn()
      .mockRejectedValueOnce({ status: 400 })
      .mockResolvedValueOnce({ text: "Transcripción del segundo modelo." });
    const provider = createGeminiProvider({
      createClient: () => fakeClient({ generateContent }),
    });

    const text = await provider.transcribeMedia(
      { data: new Uint8Array([1]), mimeType: "audio/mp4" },
      "clave",
    );

    expect(text).toBe("Transcripción del segundo modelo.");
    expect(generateContent).toHaveBeenCalledTimes(2);
  });
});
