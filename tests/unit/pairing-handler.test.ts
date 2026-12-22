import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { AiProviderError } from "@/lib/ai/errors";
import {
  handlePairingRequest,
  runPairingRequest,
  type PairingHandlerDeps,
} from "@/lib/pairings/handler";
import { recommendPairing } from "@/lib/pairings/engine";
import type { DishProfile } from "@/lib/pairings/schema";
import type { RecipeDetail } from "@/lib/recipes/queries";
import type { AiProvider } from "@/lib/ai/types";

const profile: DishProfile = {
  weight: 3,
  fat: 2,
  acidity: 2,
  sweetness: 0,
  spice: 0,
  umami: 2,
  smoke: 0,
  salt: 2,
  sauce: false,
  protein: "none",
  course: "main",
  temperature: "hot",
  cuisine: null,
};

function recipe(): RecipeDetail {
  return {
    id: "11111111-1111-4111-8111-111111111111",
    title: "Tortilla",
    description: null,
    prepMinutes: 10,
    cookMinutes: 15,
    waitMinutes: null,
    servings: 2,
    servingsEstimated: false,
    difficulty: "easy",
    mealType: "lunch",
    dishType: "quick",
    foodType: null,
    isFit: false,
    category: "eggs",
    cookingMethod: "pan",
    mainIngredient: "Huevo",
    tags: [],
    equipment: [],
    sourceUrl: null,
    sourceKind: "text",
    coverFrame: null,
    coverUrl: null,
    coverCredit: null,
    createdAt: "2026-01-01T00:00:00.000Z",
    macros: null,
    styled: null,
    miseEnPlace: null,
    tips: [],
    ingredients: [
      {
        id: "i1",
        name: "Huevo",
        quantity: 2,
        unit: "unidad",
        note: null,
        firstStep: 1,
      },
    ],
    steps: [
      {
        id: "s1",
        instruction: "Cuaja la tortilla.",
        durationSeconds: null, startSeconds: null,
        temperatures: [],
      },
    ],
  };
}

function fakeProvider(overrides: Partial<AiProvider> = {}): AiProvider {
  return {
    id: "gemini",
    validateKey: vi.fn(),
    extractRecipes: vi.fn(),
    extractRecipeFragments: vi.fn(),
    suggestSubstitutions: vi.fn(),
    inferPairingProfile: vi.fn().mockResolvedValue(profile),
    narrateRecipe: vi.fn(),
    transcribeMedia: vi.fn(),
    ...overrides,
  };
}

function deps(overrides: Partial<PairingHandlerDeps> = {}): PairingHandlerDeps {
  return {
    authenticate: async () => ({ id: "user-1" }),
    providerFor: () => fakeProvider(),
    allow: () => true,
    recipeFor: async () => recipe(),
    candidatesFor: async () => [],
    persist: async (recipeId, locale, recommendation) => ({
      profile: recommendation.profile,
      profileVersion: recommendation.profileVersion,
      recommendations: recommendation,
      catalogVersion: recommendation.catalogVersion,
      locale,
      generatedAt: "2026-11-06T00:00:00.000Z",
    }),
    ...overrides,
  };
}

function request(
  body: unknown = {
    recipeId: "11111111-1111-4111-8111-111111111111",
    locale: "es",
  },
  headers: Record<string, string> = {
    "x-ai-key": "clave",
    "content-type": "application/json",
  },
): NextRequest {
  return new NextRequest("http://localhost/api/ai/pairings", {
    method: "POST",
    headers,
    body: JSON.stringify(body),
  });
}

describe("POST /api/ai/pairings", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("responde 401 sin sesión", async () => {
    const result = await runPairingRequest(
      request(),
      deps({ authenticate: async () => null }),
    );

    expect(result).toMatchObject({ ok: false, code: "unauthorized", status: 401 });
  });

  it("responde 400 sin clave", async () => {
    const result = await runPairingRequest(
      request(undefined, { "content-type": "application/json" }),
      deps(),
    );

    expect(result).toMatchObject({ ok: false, code: "missing_key", status: 400 });
  });

  it("responde 429 cuando se supera el límite", async () => {
    const result = await runPairingRequest(
      request(),
      deps({ allow: () => false }),
    );

    expect(result).toMatchObject({ ok: false, code: "rate_limited", status: 429 });
  });

  it("responde 400 con un cuerpo inválido", async () => {
    const result = await runPairingRequest(request({ recipeId: "no" }), deps());

    expect(result).toMatchObject({
      ok: false,
      code: "invalid_request",
      status: 400,
    });
  });

  it("responde 404 si la receta no existe o no es visible", async () => {
    const result = await runPairingRequest(
      request(),
      deps({ recipeFor: async () => null }),
    );

    expect(result).toMatchObject({ ok: false, code: "not_found", status: 404 });
  });

  it("genera, persiste y devuelve la recomendación", async () => {
    const persist = vi.fn(deps().persist);
    const response = await handlePairingRequest(request(), deps({ persist }));
    const payload = (await response.json()) as {
      pairing: { recommendations: { styles: unknown[] } };
    };

    expect(response.status).toBe(200);
    expect(payload.pairing.recommendations.styles.length).toBeGreaterThan(0);
    expect(persist).toHaveBeenCalledOnce();
    expect(persist.mock.calls[0][0]).toBe(
      "11111111-1111-4111-8111-111111111111",
    );
  });

  it("propaga el error del proveedor con su estado", async () => {
    const result = await runPairingRequest(
      request(),
      deps({
        providerFor: () =>
          fakeProvider({
            inferPairingProfile: vi
              .fn()
              .mockRejectedValue(
                new AiProviderError("invalid_key", "gemini"),
              ),
          }),
      }),
    );

    expect(result).toMatchObject({ ok: false, code: "invalid_key", status: 401 });
  });

  it("no llama al proveedor si la receta no se puede leer", async () => {
    const inferPairingProfile = vi.fn();
    await runPairingRequest(
      request(),
      deps({
        recipeFor: async () => null,
        providerFor: () => fakeProvider({ inferPairingProfile }),
      }),
    );

    expect(inferPairingProfile).not.toHaveBeenCalled();
  });

  it("usa recetas propias para acompañamientos y postres", async () => {
    const fishProfile = {
      ...profile,
      weight: 2,
      fat: 4,
      salt: 3,
      protein: "fish" as const,
    };
    const salad = {
      id: "22222222-2222-4222-8222-222222222222",
      title: "Ensalada verde",
      category: "salads",
      mealType: "lunch",
      dishType: "quick",
      mainIngredient: "Lechuga",
      cookingMethod: "raw",
      tags: [],
      prepMinutes: 10,
      cookMinutes: 0,
    };
    const dessert = {
      id: "33333333-3333-4333-8333-333333333333",
      title: "Tarta de chocolate",
      category: "desserts",
      mealType: "snack",
      dishType: "quick",
      mainIngredient: "Chocolate",
      cookingMethod: "oven",
      tags: ["sweet"],
      prepMinutes: 20,
      cookMinutes: 30,
    };

    const result = await runPairingRequest(
      request(),
      deps({
        providerFor: () =>
          fakeProvider({
            inferPairingProfile: vi.fn().mockResolvedValue(fishProfile),
          }),
        candidatesFor: async () => [salad, dessert],
      }),
    );

    expect(result.ok).toBe(true);
    if (!result.ok) return;

    expect(result.pairing.recommendations.accompaniments[0].title).toBe(
      "Ensalada verde",
    );
    expect(result.pairing.recommendations.desserts[0].title).toBe(
      "Tarta de chocolate",
    );
  });

  it("la recomendación guardada conserva la instantánea de botellas", async () => {
    const recommendation = recommendPairing(profile);
    const result = await runPairingRequest(request(), deps());
    const pairing = result.ok ? result.pairing : null;

    expect(pairing?.recommendations.catalogVersion).toBe(
      recommendation.catalogVersion,
    );
    expect(pairing?.recommendations.styles[0].bottles.length).toBeGreaterThan(0);
  });
});
