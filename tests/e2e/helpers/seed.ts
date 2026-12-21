import { readFileSync } from "node:fs";
import type { DishCategory } from "../../../lib/recipes/categories";
import type { FoodType } from "../../../lib/schemas/recipe";

function readLocalEnv(): Record<string, string> {
  try {
    const contents = readFileSync(".env.local", "utf8");
    return Object.fromEntries(
      contents
        .split("\n")
        .map((line) => line.trim())
        .filter((line) => line && !line.startsWith("#") && line.includes("="))
        .map((line) => {
          const index = line.indexOf("=");
          return [line.slice(0, index), line.slice(index + 1)];
        }),
    );
  } catch {
    return {};
  }
}

const env = { ...readLocalEnv(), ...process.env };
const supabaseUrl = env.NEXT_PUBLIC_SUPABASE_URL;
const anonKey = env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

function authHeaders(accessToken: string): Record<string, string> {
  if (!supabaseUrl || !anonKey) {
    throw new Error(
      "Faltan NEXT_PUBLIC_SUPABASE_URL o NEXT_PUBLIC_SUPABASE_ANON_KEY para sembrar datos",
    );
  }

  return {
    apikey: anonKey,
    authorization: `Bearer ${accessToken}`,
    "content-type": "application/json",
  };
}

export type SeedRecipe = {
  title: string;
  prepMinutes: number | null;
  cookMinutes: number | null;
  servings?: number | null;
  servingsEstimated?: boolean;
  difficulty: "easy" | "medium" | "hard";
  mealType: "breakfast" | "lunch" | "dinner" | "snack";
  dishType: "spoon" | "quick" | "gourmet";
  foodType?: FoodType | null;
  isFit?: boolean;
  category?: DishCategory;
  tags: string[];
  sourceUrl?: string | null;
  sourceKind?: "youtube" | "text";
  cookingMethod?: string | null;
  mainIngredient?: string | null;
  macros?: Record<string, unknown> | null;
  ingredients: Array<{
    name: string;
    normalizedName: string;
    quantity: number | null;
    unit: string | null;
  }>;
  steps: string[];
  stepDurations?: Array<number | null>;
  miseEnPlace?: string[] | null;
  tips?: string[];
  stepTemperatures?: Array<
    Array<{
      celsius: number;
      context: "oil" | "oven" | "internal" | "water" | "other";
      source: "recipe" | "suggested";
    }>
  >;
};

/**
 * Siembra una receta con la sesión de invitado de la prueba. Usa la misma
 * función `create_recipe` que la aplicación, así que no necesita la clave de
 * servicio ni acceso administrativo.
 */
export async function seedRecipe(
  accessToken: string,
  recipe: SeedRecipe,
): Promise<string> {
  const seedSteps =
    recipe.steps.length > 0 ? recipe.steps : ["Preparación temporal."];

  const payload = {
    title: recipe.title,
    description: null,
    prepMinutes: recipe.prepMinutes,
    cookMinutes: recipe.cookMinutes,
    waitMinutes: null,
    servings: recipe.servings ?? null,
    servingsEstimated: recipe.servingsEstimated ?? false,
    difficulty: recipe.difficulty,
    mealType: recipe.mealType,
    dishType: recipe.dishType,
    foodType: recipe.foodType ?? null,
    isFit: recipe.isFit ?? false,
    category: recipe.category ?? "other",
    cookingMethod: recipe.cookingMethod ?? null,
    mainIngredient: recipe.mainIngredient ?? null,
    macros: recipe.macros ?? null,
    tags: recipe.tags,
    equipment: [],
    tips: recipe.tips ?? [],
    sourceUrl: recipe.sourceUrl ?? null,
    sourceKind: recipe.sourceKind ?? "text",
    miseEnPlace: recipe.miseEnPlace ?? null,
    ingredients: recipe.ingredients.map((ingredient) => ({
      name: ingredient.name,
      normalizedName: ingredient.normalizedName,
      quantity: ingredient.quantity,
      unit: ingredient.unit,
      note: null,
      firstStep: null,
    })),
    steps: seedSteps.map((instruction, index) => ({
      instruction,
      durationSeconds: recipe.stepDurations?.[index] ?? null,
      temperatures: recipe.stepTemperatures?.[index] ?? [],
    })),
  };

  const response = await fetch(`${supabaseUrl}/rest/v1/rpc/create_recipe`, {
    method: "POST",
    headers: authHeaders(accessToken),
    body: JSON.stringify({ payload }),
  });

  if (!response.ok) {
    const detail = await response.text();
    throw new Error(
      `No se pudo sembrar la receta: ${response.status} ${detail}`,
    );
  }

  const id = (await response.json()) as unknown;

  if (typeof id !== "string") {
    throw new Error("create_recipe no devolvió el id de la receta");
  }

  if (recipe.steps.length === 0) {
    const deleteResponse = await fetch(
      `${supabaseUrl}/rest/v1/recipe_steps?recipe_id=eq.${id}`,
      { method: "DELETE", headers: authHeaders(accessToken) },
    );

    if (!deleteResponse.ok) {
      throw new Error(
        `No se pudieron vaciar los pasos: ${deleteResponse.status}`,
      );
    }
  }

  return id;
}

export async function countRows(
  accessToken: string,
  table: string,
  column: string,
  value: string,
): Promise<number> {
  const response = await fetch(
    `${supabaseUrl}/rest/v1/${table}?select=id&${column}=eq.${value}`,
    { headers: authHeaders(accessToken) },
  );

  if (!response.ok) {
    throw new Error(`No se pudo contar ${table}: ${response.status}`);
  }

  const rows = (await response.json()) as Array<{ id: string }>;
  return rows.length;
}
