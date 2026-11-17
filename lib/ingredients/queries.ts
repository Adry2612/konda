import { createClient } from "@/lib/supabase/server";
import { normalizeIngredientName } from "@/lib/ingredients/normalize";
import type { IngredientHistoryItem } from "@/lib/ingredients/suggestions";

type DbIngredient = {
  name: string;
  normalized_name: string;
};

const MAX_ROWS = 500;
const MAX_SUGGESTIONS = 200;

/**
 * Nombres distintos que la persona ya usa en sus recetas y en su despensa.
 * RLS limita ambas consultas al usuario de la sesión; aquí solo se deduplica.
 */
export async function listIngredientHistory(): Promise<
  IngredientHistoryItem[]
> {
  const supabase = await createClient();
  const [pantry, recipes] = await Promise.all([
    supabase
      .from("pantry_items")
      .select("name, normalized_name")
      .limit(MAX_ROWS),
    supabase
      .from("recipe_ingredients")
      .select("name, normalized_name")
      .limit(MAX_ROWS),
  ]);

  const byNormalized = new Map<string, string>();

  for (const row of [
    ...((pantry.data as DbIngredient[] | null) ?? []),
    ...((recipes.data as DbIngredient[] | null) ?? []),
  ]) {
    const name = row.name?.trim();

    if (!name) {
      continue;
    }

    const normalizedName =
      row.normalized_name?.trim() || normalizeIngredientName(name);

    if (!byNormalized.has(normalizedName)) {
      byNormalized.set(normalizedName, name);
    }
  }

  return [...byNormalized.entries()]
    .slice(0, MAX_SUGGESTIONS)
    .map(([normalizedName, name]) => ({ name, normalizedName }));
}
