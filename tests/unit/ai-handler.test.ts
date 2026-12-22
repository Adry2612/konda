import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { AiProviderError } from "@/lib/ai/errors";
import {
  handleAiRequest,
  handleAiStream,
  runAiRequest,
  type AiHandlerDeps,
  type ExtractionStage,
} from "@/lib/ai/handler";
import { resetAiRateLimits } from "@/lib/ai/rate-limit";
import { YouTubeTranscriptError } from "@/lib/ingestion/youtube-transcript";
import type { AiProvider } from "@/lib/ai/types";

const recipe = {
  title: "Ramen de miso",
  description: null,
  prepMinutes: 20,
  cookMinutes: 30,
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
  steps: [{ instruction: "Calienta el caldo.", durationSeconds: 600 }],
  tags: [],
  equipment: [],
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

function fakeProvider(overrides: Partial<AiProvider> = {}): AiProvider {
  return {
    id: "gemini",
    validateKey: vi.fn().mockResolvedValue(undefined),
    extractRecipes: vi.fn().mockResolvedValue([recipe]),
    extractRecipeFragments: vi.fn().mockResolvedValue([]),
    suggestSubstitutions: vi.fn().mockResolvedValue([]),
    inferPairingProfile: vi.fn().mockResolvedValue({
      weight: 2,
      fat: 2,
      acidity: 2,
      sweetness: 2,
      spice: 2,
      umami: 2,
      smoke: 2,
      salt: 2,
      sauce: false,
      protein: "none",
      course: "main",
      temperature: "hot",
      cuisine: null,
    }),
    narrateRecipe: vi.fn().mockResolvedValue({
      mode: "bear",
      closing: "¡Servicio!",
      steps: recipe.steps.map((step) => ({
        speaker: "sydney",
        instruction: step.instruction,
      })),
    }),
    transcribeMedia: vi
      .fn()
      .mockResolvedValue("Transcripción de ejemplo con ingredientes y pasos."),
    ...overrides,
  };
}

function authenticated(
  overrides: Partial<AiHandlerDeps> = {},
): AiHandlerDeps {
  return {
    authenticate: async () => ({ id: "usuario-1" }),
    providerFor: () => fakeProvider(),
    allow: () => true,
    ...overrides,
  };
}

function request(
  path: string,
  options: {
    key?: string | null;
    providerId?: string;
    body?: unknown;
    accept?: string;
    chefMode?: string;
  } = {},
): NextRequest {
  const headers = new Headers();
  const key = options.key === undefined ? "clave-secreta" : options.key;

  if (key) headers.set("x-ai-key", key);
  headers.set("x-ai-provider", options.providerId ?? "gemini");
  headers.set("content-type", "application/json");
  if (options.chefMode) headers.set("x-chef-mode", options.chefMode);

  if (options.accept) headers.set("accept", options.accept);

  return new NextRequest(`http://localhost${path}`, {
    method: "POST",
    headers,
    body: options.body === undefined ? undefined : JSON.stringify(options.body),
  });
}

describe("server routes de IA", () => {
  beforeEach(() => {
    resetAiRateLimits();
    vi.restoreAllMocks();
  });

  it("rechaza sin sesión con 401 y sin caché", async () => {
    const response = await handleAiRequest(
      request("/api/ai/validate"),
      "validate",
      authenticated({ authenticate: async () => null }),
    );

    expect(response.status).toBe(401);
    expect(await response.json()).toEqual({ error: "unauthorized" });
    expect(response.headers.get("Cache-Control")).toBe("no-store");
  });

  it("rechaza un proveedor desconocido con 400 sin llamar a la red", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch");
    const providerFor = vi.fn(() => {
      throw new AiProviderError("unsupported_provider", "otro");
    });

    const response = await handleAiRequest(
      request("/api/ai/validate", { providerId: "otro" }),
      "validate",
      authenticated({ providerFor }),
    );

    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ error: "unsupported_provider" });
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("aplica el límite por usuario", async () => {
    const validateKey = vi.fn();
    const response = await handleAiRequest(
      request("/api/ai/validate"),
      "validate",
      authenticated({
        allow: () => false,
        providerFor: () => fakeProvider({ validateKey }),
      }),
    );

    expect(response.status).toBe(429);
    expect(await response.json()).toEqual({ error: "rate_limited" });
    expect(validateKey).not.toHaveBeenCalled();
  });

  it("exige la clave en la cabecera", async () => {
    const response = await handleAiRequest(
      request("/api/ai/validate", { key: null }),
      "validate",
      authenticated(),
    );

    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ error: "missing_key" });
  });

  it("valida una clave correcta", async () => {
    const response = await handleAiRequest(
      request("/api/ai/validate"),
      "validate",
      authenticated(),
    );

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ ok: true, provider: "gemini" });
  });

  it("traduce la cuota agotada a 429", async () => {
    const response = await handleAiRequest(
      request("/api/ai/validate"),
      "validate",
      authenticated({
        providerFor: () =>
          fakeProvider({
            validateKey: vi
              .fn()
              .mockRejectedValue(
                new AiProviderError("quota_exceeded", "gemini"),
              ),
          }),
      }),
    );

    expect(response.status).toBe(429);
    expect(await response.json()).toEqual({ error: "quota_exceeded" });
  });

  it("traduce una clave inválida a 401", async () => {
    const response = await handleAiRequest(
      request("/api/ai/validate"),
      "validate",
      authenticated({
        providerFor: () =>
          fakeProvider({
            validateKey: vi
              .fn()
              .mockRejectedValue(new AiProviderError("invalid_key", "gemini")),
          }),
      }),
    );

    expect(response.status).toBe(401);
    expect(await response.json()).toEqual({ error: "invalid_key" });
  });

  it("traduce el timeout a 504", async () => {
    const response = await handleAiRequest(
      request("/api/ai/extract", {
        body: { input: { kind: "text", text: "Una receta suficientemente larga" } },
      }),
      "extract",
      authenticated({
        providerFor: () =>
          fakeProvider({
            extractRecipes: vi
              .fn()
              .mockRejectedValue(new AiProviderError("timeout", "gemini")),
          }),
      }),
    );

    expect(response.status).toBe(504);
    expect(await response.json()).toEqual({ error: "timeout" });
  });

  it("traduce un resultado inválido a 422", async () => {
    const response = await handleAiRequest(
      request("/api/ai/extract", {
        body: { input: { kind: "text", text: "Una receta suficientemente larga" } },
      }),
      "extract",
      authenticated({
        providerFor: () =>
          fakeProvider({
            extractRecipes: vi
              .fn()
              .mockRejectedValue(new AiProviderError("invalid_result", "gemini")),
          }),
      }),
    );

    expect(response.status).toBe(422);
  });

  it("rechaza un cuerpo que no cumple el esquema", async () => {
    const response = await handleAiRequest(
      request("/api/ai/extract", { body: { input: { kind: "text", text: "corta" } } }),
      "extract",
      authenticated(),
    );

    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ error: "invalid_request" });
  });

  it("devuelve la receta extraída", async () => {
    const response = await handleAiRequest(
      request("/api/ai/extract", {
        body: {
          input: { kind: "text", text: "Una receta suficientemente larga" },
        },
      }),
      "extract",
      authenticated(),
    );

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({
      recipes: [recipe],
      warnings: [],
    });
  });

  it("usa la transcripción antes de enviar el vídeo al proveedor", async () => {
    const url = "https://youtu.be/abc123";
    const extractRecipe = vi
      .fn()
      .mockResolvedValue([{ ...recipe, sourceKind: "text", sourceUrl: null }]);
    const transcriptFor = vi.fn().mockResolvedValue({
      text: "Transcripción del vídeo con la receta completa.",
      language: "es",
      source: "manual",
    });

    const response = await handleAiRequest(
      request("/api/ai/extract", {
        body: { input: { kind: "youtube", url } },
      }),
      "extract",
      authenticated({
        providerFor: () => fakeProvider({ extractRecipes: extractRecipe }),
        transcriptFor,
      }),
    );

    expect(response.status).toBe(200);
    const body = (await response.json()) as {
      recipes: { sourceKind: string; sourceUrl: string }[];
    };
    expect(body.recipes[0].sourceKind).toBe("youtube");
    expect(body.recipes[0].sourceUrl).toBe(url);
    expect(transcriptFor).toHaveBeenCalledWith(url);
    expect(extractRecipe).toHaveBeenCalledOnce();
    expect(extractRecipe).toHaveBeenCalledWith(
      {
        kind: "text",
        text: "Transcripción del vídeo con la receta completa.",
      },
      "clave-secreta",
    );
  });

  it("devuelve 422 cuando no hay transcripción disponible", async () => {
    const response = await handleAiRequest(
      request("/api/ai/extract", {
        body: { input: { kind: "youtube", url: "https://youtu.be/abc123" } },
      }),
      "extract",
      authenticated({
        providerFor: () =>
          fakeProvider({
            extractRecipes: vi
              .fn()
              .mockRejectedValue(
                new AiProviderError("permission_denied", "gemini"),
              ),
          }),
        transcriptFor: vi.fn().mockResolvedValue(null),
      }),
    );

    expect(response.status).toBe(422);
    expect(await response.json()).toEqual({ error: "youtube_unavailable" });
  });

  it("no intenta transcribir una entrada de texto", async () => {
    const transcriptFor = vi.fn();

    const response = await handleAiRequest(
      request("/api/ai/extract", {
        body: {
          input: { kind: "text", text: "Una receta suficientemente larga" },
        },
      }),
      "extract",
      authenticated({
        providerFor: () =>
          fakeProvider({
            extractRecipes: vi
              .fn()
              .mockRejectedValue(
                new AiProviderError("permission_denied", "gemini"),
              ),
          }),
        transcriptFor,
      }),
    );

    expect(response.status).toBe(403);
    expect(transcriptFor).not.toHaveBeenCalled();
  });

  it("registra el modelo en los fallos sin exponer la clave", async () => {
    const sentinel = "clave-ultra-secreta-123";
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});

    await handleAiRequest(
      request("/api/ai/validate", { key: sentinel }),
      "validate",
      authenticated({
        providerFor: () =>
          fakeProvider({
            validateKey: vi
              .fn()
              .mockRejectedValue(
                new AiProviderError("provider_unavailable", "gemini", undefined, {
                  model: "gemini-flash-latest",
                  reason: "http_503",
                }),
              ),
          }),
      }),
    );

    const logged = errorSpy.mock.calls.flat().join(" ");

    expect(logged).toContain("model=gemini-flash-latest");
    expect(logged).toContain("http_503");
    expect(logged).not.toContain(sentinel);
  });

  it("nunca expone la clave en la respuesta ni en los logs", async () => {
    const sentinel = "clave-ultra-secreta-123";
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    const response = await handleAiRequest(
      request("/api/ai/validate", { key: sentinel }),
      "validate",
      authenticated({
        providerFor: () =>
          fakeProvider({
            validateKey: vi
              .fn()
              .mockRejectedValue(new AiProviderError("invalid_key", "gemini")),
          }),
      }),
    );

    const body = await response.text();
    const logged = errorSpy.mock.calls
      .flat()
      .map((entry) =>
        typeof entry === "string" ? entry : JSON.stringify(entry),
      );

    expect(body).not.toContain(sentinel);
    expect(logged.join(" ")).not.toContain(sentinel);
    expect(logged.join(" ")).toContain("invalid_key");
  });
});

const youtubeBody = {
  input: { kind: "youtube", url: "https://youtu.be/abc123" },
};

function transcript(
  text = "Transcripción con la receta completa.",
  source: "manual" | "automatic" | "description" = "manual",
) {
  return { text, language: "es", source };
}

describe("cadena de respaldo de vídeo", () => {
  beforeEach(() => {
    resetAiRateLimits();
  });

  it("no llama al proveedor con el vídeo cuando hay transcripción", async () => {
    const extractRecipe = vi.fn().mockResolvedValue([recipe]);

    await handleAiRequest(
      request("/api/ai/extract", { body: youtubeBody }),
      "extract",
      authenticated({
        providerFor: () => fakeProvider({ extractRecipes: extractRecipe }),
        transcriptFor: vi.fn().mockResolvedValue(transcript()),
      }),
    );

    expect(extractRecipe).toHaveBeenCalledOnce();
    expect(extractRecipe.mock.calls[0][0]).toMatchObject({ kind: "text" });
  });

  it("usa la descripción cuando no hay transcripción", async () => {
    const extractRecipe = vi.fn().mockResolvedValue([recipe]);

    const response = await handleAiRequest(
      request("/api/ai/extract", { body: youtubeBody }),
      "extract",
      authenticated({
        providerFor: () => fakeProvider({ extractRecipes: extractRecipe }),
        transcriptFor: vi
          .fn()
          .mockResolvedValue(transcript("Descripción con ingredientes.", "description")),
      }),
    );

    expect(response.status).toBe(200);
    expect(extractRecipe).toHaveBeenCalledOnce();
    expect(extractRecipe.mock.calls[0][0]).toEqual({
      kind: "text",
      text: "Descripción con ingredientes.",
    });
  });

  it("envía el vídeo al proveedor cuando no hay ninguna fuente de texto", async () => {
    const extractRecipe = vi.fn().mockResolvedValue([recipe]);

    const response = await handleAiRequest(
      request("/api/ai/extract", { body: youtubeBody }),
      "extract",
      authenticated({
        providerFor: () => fakeProvider({ extractRecipes: extractRecipe }),
        transcriptFor: vi.fn().mockResolvedValue(null),
      }),
    );

    expect(response.status).toBe(200);
    expect(extractRecipe).toHaveBeenCalledOnce();
    expect(extractRecipe.mock.calls[0][0]).toEqual({
      kind: "youtube",
      url: "https://youtu.be/abc123",
    });
  });

  it("prueba el vídeo si la transcripción no contenía una receta", async () => {
    const extractRecipe = vi
      .fn()
      .mockRejectedValueOnce(new AiProviderError("invalid_result", "gemini"))
      .mockResolvedValueOnce([recipe]);

    const response = await handleAiRequest(
      request("/api/ai/extract", { body: youtubeBody }),
      "extract",
      authenticated({
        providerFor: () => fakeProvider({ extractRecipes: extractRecipe }),
        transcriptFor: vi.fn().mockResolvedValue(transcript()),
      }),
    );

    expect(response.status).toBe(200);
    expect(extractRecipe).toHaveBeenCalledTimes(2);
    expect(extractRecipe.mock.calls[1][0]).toMatchObject({ kind: "youtube" });
  });
});

const longText = "Esta es una frase de relleno para la transcripción. ".repeat(
  400,
);

function fragment(title: string, instruction: string) {
  return {
    title,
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
    ingredients: [
      {
        name: "Ingrediente",
        quantity: 1,
        unit: "unidad",
        note: null,
        firstStep: 1,
      },
    ],
    steps: [{ instruction, durationSeconds: null }],
    tags: [],
    equipment: [],
    macros: null,
  };
}

describe("vídeos largos", () => {
  beforeEach(() => {
    resetAiRateLimits();
  });

  it("procesa una transcripción de más de 30.000 caracteres y devuelve todas las recetas", async () => {
    const veryLong = "Esta es una receta distinta del vídeo. ".repeat(900);
    let part = 0;

    const extractRecipeFragments = vi.fn().mockImplementation(async () => {
      part += 1;

      return [fragment(`Receta ${part}`, `Paso de la receta ${part}.`)];
    });

    const response = await handleAiRequest(
      request("/api/ai/extract", { body: youtubeBody }),
      "extract",
      authenticated({
        providerFor: () =>
          fakeProvider({
            extractRecipeFragments,
            extractRecipes: vi.fn(),
          }),
        transcriptFor: vi.fn().mockResolvedValue({
          text: veryLong,
          language: "es",
          source: "manual",
        }),
      }),
    );

    expect(veryLong.length).toBeGreaterThan(30_000);
    expect(response.status).toBe(200);
    expect(extractRecipeFragments.mock.calls.length).toBeGreaterThan(2);

    const body = (await response.json()) as {
      recipes: { title: string }[];
      warnings: string[];
    };

    expect(body.recipes.map((recipe) => recipe.title)).toEqual(
      Array.from(
        { length: extractRecipeFragments.mock.calls.length },
        (_, index) => `Receta ${index + 1}`,
      ),
    );
    expect(body.warnings).toEqual([]);
  });

  it("procesa la transcripción por partes y fusiona los fragmentos", async () => {
    const extractRecipeFragments = vi
      .fn()
      .mockResolvedValueOnce([fragment("Tortilla", "Pela las patatas.")])
      .mockResolvedValueOnce([fragment("Tortilla", "Cuaja la tortilla.")]);

    const response = await handleAiRequest(
      request("/api/ai/extract", { body: youtubeBody }),
      "extract",
      authenticated({
        providerFor: () =>
          fakeProvider({
            extractRecipeFragments,
            extractRecipes: vi.fn(),
          }),
        transcriptFor: vi.fn().mockResolvedValue({
          text: longText,
          language: "es",
          source: "manual",
        }),
      }),
    );

    expect(response.status).toBe(200);
    expect(extractRecipeFragments.mock.calls.length).toBeGreaterThan(1);

    const body = (await response.json()) as {
      recipes: { title: string; steps: unknown[] }[];
      warnings: string[];
    };

    expect(body.recipes).toHaveLength(1);
    expect(body.recipes[0].steps).toHaveLength(2);
    expect(body.warnings).toEqual([]);
  });

  it("conserva las recetas cuando una parte falla", async () => {
    const extractRecipeFragments = vi
      .fn()
      .mockResolvedValueOnce([fragment("Tortilla", "Pela las patatas.")])
      .mockRejectedValueOnce(new AiProviderError("timeout", "gemini"));

    const response = await handleAiRequest(
      request("/api/ai/extract", { body: youtubeBody }),
      "extract",
      authenticated({
        providerFor: () =>
          fakeProvider({
            extractRecipeFragments,
            extractRecipes: vi.fn(),
          }),
        transcriptFor: vi.fn().mockResolvedValue({
          text: longText,
          language: "es",
          source: "manual",
        }),
      }),
    );

    expect(response.status).toBe(200);

    const body = (await response.json()) as {
      recipes: unknown[];
      warnings: string[];
    };

    expect(body.recipes).toHaveLength(1);
    expect(body.warnings).toContain("partial");
  });

  it("falla cuando ninguna parte produce una receta", async () => {
    const response = await handleAiRequest(
      request("/api/ai/extract", { body: youtubeBody }),
      "extract",
      authenticated({
        providerFor: () =>
          fakeProvider({
            extractRecipeFragments: vi
              .fn()
              .mockRejectedValue(new AiProviderError("invalid_result", "gemini")),
            extractRecipes: vi
              .fn()
              .mockRejectedValue(new AiProviderError("permission_denied", "gemini")),
          }),
        transcriptFor: vi.fn().mockResolvedValue({
          text: longText,
          language: "es",
          source: "manual",
        }),
      }),
    );

    expect(response.status).toBe(422);
    expect(await response.json()).toEqual({ error: "invalid_result" });
  });

  it("avisa cuando la transcripción supera el máximo procesable", async () => {
    const huge = "palabra ".repeat(25_000);

    const response = await handleAiRequest(
      request("/api/ai/extract", { body: youtubeBody }),
      "extract",
      authenticated({
        providerFor: () =>
          fakeProvider({
            extractRecipeFragments: vi
              .fn()
              .mockResolvedValue([fragment("Sopa", "Cocina.")]),
            extractRecipes: vi.fn(),
          }),
        transcriptFor: vi.fn().mockResolvedValue({
          text: huge,
          language: "es",
          source: "manual",
        }),
      }),
    );

    expect(response.status).toBe(200);

    const body = (await response.json()) as { warnings: string[] };

    expect(body.warnings).toContain("truncated");
  });
});

describe("errores de transcripción", () => {
  beforeEach(() => {
    resetAiRateLimits();
  });

  it.each([
    ["tool_missing", "transcriber_missing", 503],
    ["rate_limited", "youtube_rate_limited", 429],
    ["video_unavailable", "video_unavailable", 422],
    ["failed", "youtube_unavailable", 422],
  ] as const)(
    "traduce %s a %s",
    async (transcriptCode, expectedCode, expectedStatus) => {
      const response = await handleAiRequest(
        request("/api/ai/extract", { body: youtubeBody }),
        "extract",
        authenticated({
          transcriptFor: vi
            .fn()
            .mockRejectedValue(new YouTubeTranscriptError(transcriptCode)),
        }),
      );

      expect(response.status).toBe(expectedStatus);
      expect(await response.json()).toEqual({ error: expectedCode });
    },
  );

  it("no expone el detalle de la herramienta en la respuesta", async () => {
    const response = await handleAiRequest(
      request("/api/ai/extract", { body: youtubeBody }),
      "extract",
      authenticated({
        transcriptFor: vi
          .fn()
          .mockRejectedValue(new YouTubeTranscriptError("tool_missing")),
      }),
    );

    const body = await response.text();

    expect(body).not.toContain("tool_missing");
    expect(body).not.toContain("yt-dlp");
  });
});

describe("etapas de extracción", () => {
  beforeEach(() => {
    resetAiRateLimits();
  });

  async function stagesFor(
    transcriptFor: AiHandlerDeps["transcriptFor"],
  ): Promise<ExtractionStage[]> {
    const stages: ExtractionStage[] = [];

    await runAiRequest(
      request("/api/ai/extract", { body: youtubeBody }),
      "extract",
      authenticated({
        providerFor: () => fakeProvider(),
        transcriptFor,
      }),
      (stage) => stages.push(stage),
    );

    return stages;
  }

  it("no emite la etapa de vídeo cuando hay transcripción", async () => {
    const stages = await stagesFor(vi.fn().mockResolvedValue(transcript()));

    expect(stages).toEqual(["captions", "structuring", "validating"]);
    expect(stages).not.toContain("video");
  });

  it("emite la etapa de descripción cuando esa es la fuente", async () => {
    const stages = await stagesFor(
      vi.fn().mockResolvedValue(transcript("Descripción.", "description")),
    );

    expect(stages).toEqual([
      "captions",
      "description",
      "structuring",
      "validating",
    ]);
  });

  it("emite la etapa de vídeo cuando no hay texto", async () => {
    const stages = await stagesFor(vi.fn().mockResolvedValue(null));

    expect(stages).toEqual(["captions", "video", "validating"]);
  });
});

function readEvents(raw: string): { event: string; data: unknown }[] {
  return raw
    .split("\n\n")
    .filter((chunk) => chunk.trim().length > 0)
    .map((chunk) => {
      const lines = chunk.split("\n");
      const event = lines
        .find((line) => line.startsWith("event:"))
        ?.slice("event:".length)
        .trim();
      const data = lines
        .find((line) => line.startsWith("data:"))
        ?.slice("data:".length)
        .trim();

      return {
        event: event ?? "",
        data: data ? (JSON.parse(data) as unknown) : null,
      };
    });
}

describe("streaming de extracción", () => {
  beforeEach(() => {
    resetAiRateLimits();
    vi.restoreAllMocks();
  });

  it("emite etapas, resultado y no incluye la clave", async () => {
    const response = await handleAiStream(
      request("/api/ai/extract", {
        body: youtubeBody,
        accept: "text/event-stream",
        key: "clave-ultra-secreta-123",
      }),
      "extract",
      authenticated({
        transcriptFor: vi.fn().mockResolvedValue(transcript()),
      }),
    );

    expect(response.status).toBe(200);
    expect(response.headers.get("Content-Type")).toContain("text/event-stream");
    expect(response.headers.get("Cache-Control")).toBe("no-store");

    const raw = await response.text();
    const events = readEvents(raw);

    expect(events.map((event) => event.event)).toEqual([
      "stage",
      "stage",
      "stage",
      "result",
    ]);
    expect(events.slice(0, 3).map((event) => event.data)).toEqual([
      { id: "captions" },
      { id: "structuring" },
      { id: "validating" },
    ]);
    expect(events[3].data).toMatchObject({
      recipes: [{ title: recipe.title }],
    });
    expect(raw).not.toContain("clave-ultra-secreta-123");
  });

  it("emite el error en el flujo y el JSON con el mismo código", async () => {
    const providerFor = () =>
      fakeProvider({
        validateKey: vi
          .fn()
          .mockRejectedValue(new AiProviderError("invalid_key", "gemini")),
        extractRecipes: vi
          .fn()
          .mockRejectedValue(new AiProviderError("invalid_key", "gemini")),
      });

    const streamed = await handleAiStream(
      request("/api/ai/extract", {
        body: youtubeBody,
        accept: "text/event-stream",
      }),
      "extract",
      authenticated({
        providerFor,
        transcriptFor: vi.fn().mockResolvedValue(null),
      }),
    );
    const events = readEvents(await streamed.text());
    const errorEvent = events.find((event) => event.event === "error");

    const jsonResponse = await handleAiRequest(
      request("/api/ai/extract", { body: youtubeBody }),
      "extract",
      authenticated({
        providerFor,
        transcriptFor: vi.fn().mockResolvedValue(null),
      }),
    );

    expect(errorEvent?.data).toEqual({ error: "invalid_key" });
    expect(await jsonResponse.json()).toEqual({ error: "invalid_key" });
    expect(jsonResponse.status).toBe(401);
  });

  it("mantiene la sesión obligatoria antes de abrir el flujo", async () => {
    const response = await handleAiStream(
      request("/api/ai/extract", {
        body: youtubeBody,
        accept: "text/event-stream",
      }),
      "extract",
      authenticated({ authenticate: async () => null }),
    );

    expect(response.status).toBe(401);
    expect(response.headers.get("Content-Type")).toContain("application/json");
  });

  it("narra cada borrador cuando el modo está activo", async () => {
    const narrateRecipe = vi.fn().mockResolvedValue({
      mode: "bear",
      closing: "¡Servicio!",
      steps: [
        {
          speaker: "carmy",
          instruction: "Calienta el caldo como si fuera el servicio.",
        },
      ],
    });
    const provider = fakeProvider({ narrateRecipe });

    const response = await handleAiRequest(
      request("/api/ai/extract", {
        body: {
          input: { kind: "text", text: "Una receta suficientemente larga" },
        },
        chefMode: "bear",
      }),
      "extract",
      authenticated({ providerFor: () => provider }),
    );
    const body = (await response.json()) as {
      recipes: Array<{ styled: unknown }>;
    };

    expect(response.status).toBe(200);
    expect(narrateRecipe).toHaveBeenCalledOnce();
    expect(narrateRecipe.mock.calls[0][0]).toMatchObject({
      mode: "bear",
      recipe: { title: "Ramen de miso" },
    });
    expect(body.recipes[0].styled).toEqual({
      mode: "bear",
      closing: "¡Servicio!",
      steps: [
        {
          speaker: "carmy",
          instruction: "Calienta el caldo como si fuera el servicio.",
        },
      ],
    });
  });

  it("deja styled en null si la narración falla", async () => {
    const provider = fakeProvider({
      narrateRecipe: vi
        .fn()
        .mockRejectedValue(new AiProviderError("timeout", "gemini")),
    });

    const response = await handleAiRequest(
      request("/api/ai/extract", {
        body: {
          input: { kind: "text", text: "Una receta suficientemente larga" },
        },
        chefMode: "bear",
      }),
      "extract",
      authenticated({ providerFor: () => provider }),
    );
    const body = (await response.json()) as {
      recipes: Array<{ styled: unknown; title: string }>;
    };

    expect(response.status).toBe(200);
    expect(body.recipes[0].styled).toBeNull();
    expect(body.recipes[0].title).toBe("Ramen de miso");
  });

  it("no narra si el modo está desactivado", async () => {
    const narrateRecipe = vi.fn();
    const provider = fakeProvider({ narrateRecipe });

    const response = await handleAiRequest(
      request("/api/ai/extract", {
        body: {
          input: { kind: "text", text: "Una receta suficientemente larga" },
        },
      }),
      "extract",
      authenticated({ providerFor: () => provider }),
    );
    const body = (await response.json()) as {
      recipes: Array<Record<string, unknown>>;
    };

    expect(response.status).toBe(200);
    expect(narrateRecipe).not.toHaveBeenCalled();
    expect(body.recipes[0]).not.toHaveProperty("styled");
  });

  it("mueve un primer paso de mise en place al bloque de preparación", async () => {
    const provider = fakeProvider({
      extractRecipes: vi.fn().mockResolvedValue([
        {
          ...recipe,
          miseEnPlace: null,
          steps: [
            {
              instruction: "Mise en place: pela la cebolla; corta el pollo.",
              durationSeconds: null,
              temperatures: [],
            },
            {
              instruction: "Fríe el pollo.",
              durationSeconds: null,
              temperatures: [],
            },
          ],
        },
      ]),
    });

    const response = await handleAiRequest(
      request("/api/ai/extract", {
        body: {
          input: { kind: "text", text: "Una receta suficientemente larga" },
        },
      }),
      "extract",
      authenticated({ providerFor: () => provider }),
    );
    const body = (await response.json()) as {
      recipes: Array<{
        miseEnPlace: string[] | null;
        steps: Array<{ instruction: string }>;
      }>;
    };

    expect(response.status).toBe(200);
    expect(body.recipes[0].miseEnPlace).toEqual([
      "pela la cebolla",
      "corta el pollo",
    ]);
    expect(body.recipes[0].steps).toEqual([
      expect.objectContaining({ instruction: "Fríe el pollo." }),
    ]);
  });

  it("extrae una receta social y conserva URL canónica y miniatura", async () => {
    const socialFor = vi.fn().mockResolvedValue({
      canonicalUrl: "https://www.instagram.com/reel/Cx3fO5WoWo5/",
      thumbnailUrl:
        "https://instagram.fvlc1-2.fna.fbcdn.net/v/t51/thumbnail.jpg",
      transcript: {
        text: "Tarta de cereales con 300 g de cereales y 150 g de mantequilla. ".repeat(
          4,
        ),
        language: "es",
        source: "description",
      },
    });

    const response = await handleAiRequest(
      request("/api/ai/extract", {
        body: {
          input: {
            kind: "social",
            platform: "instagram",
            url: "https://www.instagram.com/reel/Cx3fO5WoWo5/",
          },
        },
      }),
      "extract",
      authenticated({ socialFor }),
    );
    const body = (await response.json()) as {
      recipes: Array<{
        sourceKind: string;
        sourceUrl: string;
        sourceThumbnailUrl: string;
      }>;
    };

    expect(response.status).toBe(200);
    expect(socialFor).toHaveBeenCalledOnce();
    expect(socialFor.mock.calls[0][1].transcribe).toEqual(expect.any(Function));
    expect(body.recipes[0]).toMatchObject({
      sourceKind: "instagram",
      sourceUrl: "https://www.instagram.com/reel/Cx3fO5WoWo5/",
      sourceThumbnailUrl:
        "https://instagram.fvlc1-2.fna.fbcdn.net/v/t51/thumbnail.jpg",
    });
  });

  it("emite la etapa de transcripción de audio en el flujo", async () => {
    const socialFor = vi.fn().mockImplementation(async (_url, deps) => {
      deps.onTranscribing?.();

      return {
        canonicalUrl: "https://www.tiktok.com/@cocina/video/123",
        thumbnailUrl: null,
        transcript: {
          text: "Transcripción del audio con ingredientes y pasos. ".repeat(4),
          language: "es",
          source: "audio",
        },
      };
    });

    const response = await handleAiStream(
      request("/api/ai/extract", {
        body: {
          input: {
            kind: "social",
            platform: "tiktok",
            url: "https://www.tiktok.com/@cocina/video/123",
          },
        },
        accept: "text/event-stream",
      }),
      "extract",
      authenticated({ socialFor }),
    );
    const events = readEvents(await response.text());
    const stages = events
      .filter((event) => event.event === "stage")
      .map((event) => (event.data as { id?: string }).id);

    expect(stages).toContain("transcribing");
  });

  it("explica que Instagram requiere login", async () => {
    const response = await handleAiRequest(
      request("/api/ai/extract", {
        body: {
          input: {
            kind: "social",
            platform: "instagram",
            url: "https://www.instagram.com/reel/abc/",
          },
        },
      }),
      "extract",
      authenticated({
        socialFor: vi
          .fn()
          .mockRejectedValue(new YouTubeTranscriptError("login_required")),
      }),
    );

    expect(response.status).toBe(422);
    expect(await response.json()).toEqual({
      error: "social_login_required",
    });
  });

  it("falla si no hay transcripción ni audio utilizable", async () => {
    const response = await handleAiRequest(
      request("/api/ai/extract", {
        body: {
          input: {
            kind: "social",
            platform: "tiktok",
            url: "https://www.tiktok.com/@cocina/video/123",
          },
        },
      }),
      "extract",
      authenticated({
        socialFor: vi.fn().mockResolvedValue({
          canonicalUrl: "https://www.tiktok.com/@cocina/video/123",
          thumbnailUrl: null,
          transcript: null,
        }),
      }),
    );

    expect(response.status).toBe(503);
    expect(await response.json()).toEqual({
      error: "transcription_failed",
    });
  });
});
