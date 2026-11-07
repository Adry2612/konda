import { createClient } from "@/lib/supabase/server";
import {
  dishProfileSchema,
  pairingRecipeCandidateSchema,
  pairingRecommendationSchema,
  type PairingRecipeCandidate,
  type PairingRecommendation,
  type PersistedPairing,
} from "@/lib/pairings/schema";

type PairingRow = {
  profile: unknown;
  profile_version: number;
  recommendations: unknown;
  catalog_version: string;
  locale: "es" | "en";
  generated_at: string;
};

export function parsePersistedPairing(
  row: PairingRow,
): PersistedPairing | null {
  const profile = dishProfileSchema.safeParse(row.profile);
  const recommendations = pairingRecommendationSchema.safeParse(
    row.recommendations,
  );

  if (!profile.success || !recommendations.success) {
    return null;
  }

  return {
    profile: profile.data,
    profileVersion: row.profile_version,
    recommendations: recommendations.data,
    catalogVersion: row.catalog_version,
    locale: row.locale,
    generatedAt: row.generated_at,
  };
}

export async function getPairing(
  recipeId: string,
  locale: "es" | "en",
): Promise<PersistedPairing | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("recipe_pairings")
    .select(
      "profile, profile_version, recommendations, catalog_version, locale, generated_at",
    )
    .eq("recipe_id", recipeId)
    .eq("locale", locale)
    .maybeSingle();

  if (error || !data) {
    return null;
  }

  return parsePersistedPairing(data as PairingRow);
}

export async function savePairing(
  recipeId: string,
  locale: "es" | "en",
  recommendation: PairingRecommendation,
): Promise<PersistedPairing> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    throw new Error("not_authenticated");
  }

  const generatedAt = new Date().toISOString();
  const { error } = await supabase.from("recipe_pairings").upsert(
    {
      recipe_id: recipeId,
      user_id: user.id,
      profile: recommendation.profile,
      profile_version: recommendation.profileVersion,
      recommendations: recommendation,
      catalog_version: recommendation.catalogVersion,
      locale,
      generated_at: generatedAt,
    },
    { onConflict: "recipe_id,locale" },
  );

  if (error) {
    throw new Error(`pairing_save_failed:${error.code ?? "unknown"}`);
  }

  return {
    profile: recommendation.profile,
    profileVersion: recommendation.profileVersion,
    recommendations: recommendation,
    catalogVersion: recommendation.catalogVersion,
    locale,
    generatedAt,
  };
}

type CandidateRow = {
  id: string;
  title: string;
  category: string | null;
  meal_type: string;
  dish_type: string;
  main_ingredient: string | null;
  cooking_method: string | null;
  tags: string[] | null;
  prep_minutes: number | null;
  cook_minutes: number | null;
};

/**
 * Recetas de la biblioteca que pueden funcionar como acompañamiento o
 * postre. Si la consulta falla, se devuelve una lista vacía: el maridaje de
 * bebidas sigue funcionando y no se inventan platos.
 */
export async function getPairingRecipeCandidates(
  excludeId: string,
): Promise<PairingRecipeCandidate[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("recipes")
    .select(
      "id, title, category, meal_type, dish_type, main_ingredient, cooking_method, tags, prep_minutes, cook_minutes",
    )
    .neq("id", excludeId)
    .limit(200);

  if (error || !data) {
    return [];
  }

  return (data as CandidateRow[]).flatMap((row) => {
    const parsed = pairingRecipeCandidateSchema.safeParse({
      id: row.id,
      title: row.title,
      category: row.category ?? "other",
      mealType: row.meal_type,
      dishType: row.dish_type,
      mainIngredient: row.main_ingredient,
      cookingMethod: row.cooking_method,
      tags: row.tags ?? [],
      prepMinutes: row.prep_minutes,
      cookMinutes: row.cook_minutes,
    });

    return parsed.success ? [parsed.data] : [];
  });
}
