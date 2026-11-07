import { createClient } from "@/lib/supabase/server";

export type PantryItem = {
  id: string;
  name: string;
  quantity: number | null;
  unit: string | null;
};

export type PantryMatch = {
  recipeId: string;
  title: string;
  totalMinutes: number;
  totalIngredients: number;
  missingCount: number;
  missingNames: string[];
  coverage: number;
};

type DbPantryItem = {
  id: string;
  name: string;
  quantity: number | string | null;
  unit: string | null;
};

type DbMatch = {
  recipe_id: string;
  title: string;
  total_minutes: number;
  total_ingredients: number;
  missing_count: number;
  missing_names: string[];
  coverage: number | string;
};

function toNumber(value: number | string | null): number | null {
  if (value === null) {
    return null;
  }

  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

export async function listPantryItems(): Promise<PantryItem[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("pantry_items")
    .select("id,name,quantity,unit")
    .order("name", { ascending: true });

  if (error || !data) {
    return [];
  }

  return (data as DbPantryItem[]).map((item) => ({
    id: item.id,
    name: item.name,
    quantity: toNumber(item.quantity),
    unit: item.unit,
  }));
}

export async function listPantryMatches(): Promise<PantryMatch[]> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("pantry_recipe_matches");

  if (error || !data) {
    return [];
  }

  return (data as DbMatch[]).map((match) => ({
    recipeId: match.recipe_id,
    title: match.title,
    totalMinutes: match.total_minutes,
    totalIngredients: match.total_ingredients,
    missingCount: match.missing_count,
    missingNames: match.missing_names ?? [],
    coverage: Number(match.coverage),
  }));
}

export async function hasAnyRecipe(): Promise<boolean> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("recipes")
    .select("id")
    .limit(1)
    .maybeSingle();

  return Boolean(data);
}
