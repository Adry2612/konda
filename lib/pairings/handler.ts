import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { consumeAiRequest } from "@/lib/ai/rate-limit";
import { isAiProviderError } from "@/lib/ai/errors";
import { getProvider } from "@/lib/ai";
import { AI_STATUS_BY_CODE } from "@/lib/ai/handler";
import type { AiProvider, PairingProfileInput } from "@/lib/ai/types";
import { getRecipe, type RecipeDetail } from "@/lib/recipes/queries";
import { recommendPairing } from "@/lib/pairings/engine";
import { getPairingRecipeCandidates, savePairing } from "@/lib/pairings/queries";
import type {
  PairingRecipeCandidate,
  PersistedPairing,
} from "@/lib/pairings/schema";

const pairingRequestSchema = z.object({
  recipeId: z.uuid(),
  locale: z.enum(["es", "en"]),
});

export type PairingHandlerDeps = {
  authenticate: () => Promise<{ id: string } | null>;
  providerFor: (id: string) => AiProvider;
  allow: (key: string) => boolean;
  recipeFor: (id: string) => Promise<RecipeDetail | null>;
  candidatesFor: (id: string) => Promise<PairingRecipeCandidate[]>;
  persist: (
    recipeId: string,
    locale: "es" | "en",
    recommendation: ReturnType<typeof recommendPairing>,
  ) => Promise<PersistedPairing>;
};

export type PairingRunResult =
  | { ok: true; pairing: PersistedPairing }
  | { ok: false; code: string; status: number };

const defaultDeps: PairingHandlerDeps = {
  authenticate: async () => {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    return user ? { id: user.id } : null;
  },
  providerFor: getProvider,
  allow: (key) => consumeAiRequest(key),
  recipeFor: getRecipe,
  candidatesFor: getPairingRecipeCandidates,
  persist: savePairing,
};

function recipeInput(recipe: RecipeDetail): PairingProfileInput {
  return {
    recipe: {
      title: recipe.title,
      description: recipe.description,
      ingredients: recipe.ingredients.map((ingredient) => ingredient.name),
      steps: recipe.steps.map((step) => step.instruction),
      cookingMethod: recipe.cookingMethod,
      category: recipe.category,
      mainIngredient: recipe.mainIngredient,
      mealType: recipe.mealType,
    },
  };
}

export async function runPairingRequest(
  request: NextRequest,
  deps: PairingHandlerDeps = defaultDeps,
): Promise<PairingRunResult> {
  try {
    const user = await deps.authenticate();

    if (!user) {
      return { ok: false, code: "unauthorized", status: 401 };
    }

    if (!deps.allow(`${user.id}:pairings`)) {
      return { ok: false, code: "rate_limited", status: 429 };
    }

    const apiKey = request.headers.get("x-ai-key")?.trim();

    if (!apiKey) {
      return { ok: false, code: "missing_key", status: 400 };
    }

    const providerId =
      request.headers.get("x-ai-provider")?.trim() || "gemini";
    const provider = deps.providerFor(providerId);

    const body = pairingRequestSchema.safeParse(
      await request.json().catch(() => null),
    );

    if (!body.success) {
      return { ok: false, code: "invalid_request", status: 400 };
    }

    const recipe = await deps.recipeFor(body.data.recipeId);

    if (!recipe) {
      return { ok: false, code: "not_found", status: 404 };
    }

    const profile = await provider.inferPairingProfile(
      recipeInput(recipe),
      apiKey,
    );
    const candidates = await deps
      .candidatesFor(recipe.id)
      .catch(() => []);
    const recommendation = recommendPairing(profile, {
      locale: body.data.locale,
      recipes: candidates,
      excludeRecipeId: recipe.id,
    });
    const pairing = await deps.persist(
      recipe.id,
      body.data.locale,
      recommendation,
    );

    return { ok: true, pairing };
  } catch (error) {
    if (isAiProviderError(error)) {
      return {
        ok: false,
        code: error.code,
        status: AI_STATUS_BY_CODE[error.code] ?? 500,
      };
    }

    return { ok: false, code: "internal_error", status: 500 };
  }
}

export async function handlePairingRequest(
  request: NextRequest,
  deps: PairingHandlerDeps = defaultDeps,
): Promise<NextResponse> {
  const result = await runPairingRequest(request, deps);

  return result.ok
    ? NextResponse.json(
        { pairing: result.pairing },
        { headers: { "Cache-Control": "no-store" } },
      )
    : NextResponse.json(
        { error: result.code },
        { status: result.status, headers: { "Cache-Control": "no-store" } },
      );
}
