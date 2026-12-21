import { createClient } from "@/lib/supabase/server";
import type { LibraryFilters } from "@/lib/recipes/filters";
import type { DishCategory } from "@/lib/recipes/categories";
import { capitalizeIngredientName } from "@/lib/recipes/format";
import type {
  CookingMethod,
  FoodType,
  RecipeMacros,
  RecipeTemperature,
  StyledRecipe,
} from "@/lib/schemas/recipe";
import { stepTemperatureSchema, styledRecipeSchema } from "@/lib/schemas/recipe";
import { isCoverFrame, type CoverFrame } from "@/lib/media/youtube-covers";
import { coverPublicUrl, type CoverCredit } from "@/lib/media/cover";
import { miseTasksFromStep } from "@/lib/recipes/mise-en-place";

const COOKING_METHODS: readonly CookingMethod[] = [
  "oven",
  "pan",
  "grill",
  "stew",
  "boil",
  "fry",
  "steam",
  "raw",
  "other",
];

function isCookingMethod(value: unknown): value is CookingMethod {
  return (
    typeof value === "string" &&
    (COOKING_METHODS as readonly string[]).includes(value)
  );
}

const FOOD_TYPES: readonly FoodType[] = [
  "sweet",
  "savory",
  "baking",
  "sauce",
  "bread",
  "drink",
];

function isFoodType(value: unknown): value is FoodType {
  return (
    typeof value === "string" &&
    (FOOD_TYPES as readonly string[]).includes(value)
  );
}

export type DbRecipe = {
  id: string;
  title: string;
  description: string | null;
  prep_minutes: number | null;
  cook_minutes: number | null;
  wait_minutes: number | null;
  servings: number | null;
  servings_estimated: boolean | null;
  difficulty: string;
  meal_type: string;
  dish_type: string;
  category: DishCategory;
  food_type: string | null;
  is_fit: boolean | null;
  cooking_method: string | null;
  main_ingredient: string | null;
  equipment: string[] | null;
  macros: unknown;
  tags: string[] | null;
  source_url: string | null;
  source_kind: string;
  cover_frame: string | null;
  cover_path: string | null;
  cover_credit: unknown;
  styled: unknown;
  mise_en_place: string[] | null;
  tips: string[] | null;
  created_at: string;
};

type DbIngredient = {
  id: string;
  position: number;
  name: string;
  quantity: number | string | null;
  unit: string | null;
  note: string | null;
  first_step: number | null;
};

type DbStep = {
  id: string;
  position: number;
  instruction: string;
  duration_seconds: number | null;
  start_seconds: number | null;
  temperatures: unknown;
};

export type RecipeSummary = {
  id: string;
  title: string;
  prepMinutes: number | null;
  cookMinutes: number | null;
  waitMinutes: number | null;
  servings: number | null;
  servingsEstimated: boolean;
  difficulty: string;
  mealType: string;
  dishType: string;
  category: DishCategory;
  foodType: FoodType | null;
  isFit: boolean;
  cookingMethod: CookingMethod | null;
  mainIngredient: string | null;
  tags: string[];
  equipment: string[];
  sourceUrl: string | null;
  sourceKind: string;
  coverFrame: CoverFrame | null;
  coverUrl: string | null;
  coverCredit: CoverCredit | null;
  createdAt: string;
};

export type { CoverCredit };

export type RecipeDetail = RecipeSummary & {
  description: string | null;
  macros: RecipeMacros | null;
  styled: StyledRecipe | null;
  miseEnPlace: string[] | null;
  tips: string[];
  ingredients: Array<{
    id: string;
    name: string;
    quantity: number | null;
    unit: string | null;
    note: string | null;
    firstStep: number | null;
  }>;
  steps: Array<{
    id: string;
    instruction: string;
    durationSeconds: number | null;
    startSeconds: number | null;
    temperatures: RecipeTemperature[];
  }>;
};

function storageCoverUrl(path: string | null): string | null {
  return coverPublicUrl(process.env.NEXT_PUBLIC_SUPABASE_URL, path);
}

export function parseStyledRecipe(raw: unknown): StyledRecipe | null {
  const parsed = styledRecipeSchema.safeParse(raw);

  return parsed.success ? parsed.data : null;
}

/**
 * Las filas antiguas no tienen temperaturas y las nuevas guardan JSON. Un
 * valor corrupto se ignora para no romper el detalle de la receta.
 */
export function parseTemperatures(raw: unknown): RecipeTemperature[] {
  if (!Array.isArray(raw)) {
    return [];
  }

  return raw.flatMap((item) => {
    const parsed = stepTemperatureSchema.safeParse(item);

    return parsed.success ? [parsed.data] : [];
  });
}

/**
 * Recetas guardadas antes de este cambio pueden tener la preparación previa
 * como primer paso. Se reclasifica al leer sin inventar tareas nuevas.
 */
function normalizeDetailMise(recipe: RecipeDetail): RecipeDetail {
  if (recipe.miseEnPlace && recipe.miseEnPlace.length > 0) {
    return recipe;
  }

  if (recipe.steps.length < 2) {
    return recipe;
  }

  const [first, ...rest] = recipe.steps;
  const tasks = miseTasksFromStep(first.instruction);

  if (tasks === null) {
    return recipe;
  }

  return tasks.length > 0
    ? { ...recipe, miseEnPlace: tasks, steps: rest }
    : { ...recipe, steps: rest };
}

function toCoverCredit(raw: unknown): CoverCredit | null {
  if (!raw || typeof raw !== "object") {
    return null;
  }

  const value = raw as Record<string, unknown>;
  const author = typeof value.author === "string" ? value.author : null;
  const license = typeof value.license === "string" ? value.license : null;
  const licenseUrl = typeof value.licenseUrl === "string" ? value.licenseUrl : null;
  const sourceUrl = typeof value.sourceUrl === "string" ? value.sourceUrl : null;

  return author && license && licenseUrl && sourceUrl
    ? { author, license, licenseUrl, sourceUrl }
    : null;
}

export function toSummary(row: DbRecipe): RecipeSummary {
  return {
    id: row.id,
    title: row.title,
    prepMinutes: row.prep_minutes,
    cookMinutes: row.cook_minutes,
    waitMinutes: row.wait_minutes ?? null,
    servings: row.servings ?? null,
    servingsEstimated: row.servings_estimated ?? false,
    difficulty: row.difficulty,
    mealType: row.meal_type,
    dishType: row.dish_type,
    category: row.category ?? "other",
    foodType: isFoodType(row.food_type) ? row.food_type : null,
    isFit: row.is_fit ?? false,
    cookingMethod: isCookingMethod(row.cooking_method)
      ? row.cooking_method
      : null,
    mainIngredient: row.main_ingredient ?? null,
    tags: row.tags ?? [],
    equipment: row.equipment ?? [],
    sourceUrl: row.source_url,
    sourceKind: row.source_kind,
    coverFrame: isCoverFrame(row.cover_frame) ? row.cover_frame : null,
    coverUrl: storageCoverUrl(row.cover_path),
    coverCredit: toCoverCredit(row.cover_credit),
    createdAt: row.created_at,
  };
}

function toNumber(value: number | string | null | undefined): number | null {
  if (value === null || value === undefined) {
    return null;
  }

  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

/**
 * Las macros nuevas declaran su base; las antiguas no la tienen y se
 * identifican como `legacy` para mostrarse como «valores originales».
 */
function toMacros(raw: unknown): RecipeMacros | null {
  if (!raw || typeof raw !== "object") {
    return null;
  }

  const value = raw as Record<string, unknown>;

  return {
    kcal: toNumber(value.kcal as number | string | null | undefined),
    protein: toNumber(value.protein as number | string | null | undefined),
    carbs: toNumber(value.carbs as number | string | null | undefined),
    fat: toNumber(value.fat as number | string | null | undefined),
    estimated: true,
    basis: value.basis === "per100g" ? "per100g" : "legacy",
    totalGrams: toNumber(
      value.totalGrams as number | string | null | undefined,
    ),
  };
}

export async function listRecipes(
  filters: LibraryFilters,
): Promise<RecipeSummary[]> {
  const supabase = await createClient();
  const args: Record<string, unknown> = {
    search_query: filters.search || null,
    meal_filter: filters.mealType,
    dish_filter: filters.dishType,
    max_minutes: filters.maxMinutes,
    food_filter: filters.foodType,
    fit_filter: filters.isFit ? true : null,
  };

  // Se envía solo cuando hace falta para no romper con una base sin migrar.
  if (filters.category) {
    args.category_filter = filters.category;
  }

  const { data, error } = await supabase.rpc("list_recipes", args);

  if (error || !data) {
    return [];
  }

  return (data as DbRecipe[]).map(toSummary);
}

export async function listRecentRecipes(
  limit = 6,
): Promise<RecipeSummary[]> {
  const supabase = await createClient();
  const bounded = Math.min(Math.max(Math.trunc(limit) || 1, 1), 24);
  const { data, error } = await supabase
    .from("recipes")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(bounded);

  if (error || !data) {
    return [];
  }

  return (data as DbRecipe[]).map(toSummary);
}

export async function getRecipe(id: string): Promise<RecipeDetail | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("recipes")
    .select("*, recipe_ingredients(*), recipe_steps(*)")
    .eq("id", id)
    .maybeSingle();

  if (error || !data) {
    return null;
  }

  const row = data as DbRecipe & {
    recipe_ingredients: DbIngredient[] | null;
    recipe_steps: DbStep[] | null;
  };

  const ingredients = [...(row.recipe_ingredients ?? [])]
    .sort((a, b) => a.position - b.position)
    .map((ingredient) => ({
      id: ingredient.id,
      name: capitalizeIngredientName(ingredient.name),
      quantity: toNumber(ingredient.quantity),
      unit: ingredient.unit,
      note: ingredient.note,
      firstStep: ingredient.first_step,
    }));

  const steps = [...(row.recipe_steps ?? [])]
    .sort((a, b) => a.position - b.position)
    .map((step) => ({
      id: step.id,
      instruction: step.instruction,
      durationSeconds: step.duration_seconds,
      startSeconds: step.start_seconds,
      temperatures: parseTemperatures(step.temperatures),
    }));

  return normalizeDetailMise({
    ...toSummary(row),
    description: row.description,
    macros: toMacros(row.macros),
    styled: parseStyledRecipe(row.styled),
    miseEnPlace: row.mise_en_place ?? null,
    tips: row.tips ?? [],
    ingredients,
    steps,
  });
}
