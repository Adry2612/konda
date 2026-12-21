import { normalizeIngredientName } from "@/lib/ingredients/normalize";
import { normalizeEquipment } from "@/lib/recipes/equipment";
import { normalizeTags } from "@/lib/recipes/tags";
import { normalizeTips } from "@/lib/recipes/tips";
import type { DishCategory } from "@/lib/recipes/categories";
import {
  recipeDraftSchema,
  type FoodType,
  type RecipeDraft,
  type RecipeFragment,
  type RecipeIngredient,
  type RecipeStep,
  type RecipeTemperature,
} from "@/lib/schemas/recipe";

export type MergeSource = {
  sourceUrl: string | null;
  sourceKind: RecipeDraft["sourceKind"];
};

type AccumulatedMacros = {
  kcal: number | null;
  protein: number | null;
  carbs: number | null;
  fat: number | null;
  basis: RecipeDraft["macros"]["basis"] | null;
  totalGrams: number | null;
};

type Accumulated = {
  title: string;
  normalizedTitle: string;
  description: string | null;
  prepMinutes: number | null;
  cookMinutes: number | null;
  waitMinutes: number | null;
  servings: number | null;
  servingsEstimated: boolean | null;
  difficulty: RecipeDraft["difficulty"] | null;
  mealType: RecipeDraft["mealType"] | null;
  dishType: RecipeDraft["dishType"] | null;
  foodType: FoodType | null;
  isFit: boolean | null;
  category: DishCategory | null;
  cookingMethod: RecipeDraft["cookingMethod"] | null;
  mainIngredient: string | null;
  ingredients: Map<string, { ingredient: RecipeIngredient; order: number }>;
  steps: RecipeStep[];
  miseEnPlace: string[] | null;
  tags: string[];
  equipment: string[];
  tips: string[];
  macros: AccumulatedMacros;
};

const DIACRITICS = /[\u0300-\u036f]/g;

export function normalizeRecipeTitle(title: string): string {
  return title
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(DIACRITICS, "")
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function titleTokens(normalized: string): string[] {
  return normalized
    .split(" ")
    .filter((token) => token.length > 2 || /^\d+$/.test(token));
}

function jaccard(a: string[], b: string[]): number {
  const left = new Set(a);
  const right = new Set(b);
  let intersection = 0;

  for (const token of left) {
    if (right.has(token)) {
      intersection += 1;
    }
  }

  const union = new Set([...left, ...right]).size;

  return union === 0 ? 0 : intersection / union;
}

/**
 * Dos fragmentos describen la misma receta cuando el título es igual, uno
 * contiene al otro o comparten la mayoría de palabras significativas.
 */
export function titlesAreSimilar(first: string, second: string): boolean {
  const a = normalizeRecipeTitle(first);
  const b = normalizeRecipeTitle(second);

  if (!a || !b) {
    return false;
  }

  if (a === b || a.includes(b) || b.includes(a)) {
    return true;
  }

  return jaccard(titleTokens(a), titleTokens(b)) >= 0.6;
}

function longerText(
  current: string | null,
  candidate: string | null,
): string | null {
  if (!candidate) {
    return current;
  }

  if (!current || candidate.trim().length > current.trim().length) {
    return candidate;
  }

  return current;
}

function normalizeInstruction(instruction: string): string {
  return instruction
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ")
    .replace(/[.!?]+$/, "");
}

function normalizeMiseTask(task: string): string {
  return task
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(DIACRITICS, "")
    .replace(/\s+/g, " ");
}

/**
 * Concatena el mise en place sin duplicados y conserva el orden de aparición.
 * Si dos fragmentos aportan tareas, la primera lista manda.
 */
function mergeMise(
  current: string[] | null,
  incoming: string[] | null | undefined,
): string[] | null {
  if (!incoming || incoming.length === 0) {
    return current;
  }

  const merged = [...(current ?? [])];
  const seen = new Set(merged.map(normalizeMiseTask));

  for (const task of incoming) {
    const key = normalizeMiseTask(task);

    if (!key || seen.has(key)) {
      continue;
    }

    seen.add(key);
    merged.push(task.trim());

    if (merged.length >= 12) {
      break;
    }
  }

  return merged.length > 0 ? merged : null;
}

/**
 * Deduplica por contexto y prioriza la temperatura de la receta sobre la
 * sugerida. El orden de los contextos ya presentes se conserva.
 */
function mergeTemperatures(
  current: RecipeTemperature[],
  incoming: RecipeTemperature[] | undefined,
): RecipeTemperature[] {
  const byContext = new Map<string, RecipeTemperature>();

  for (const temperature of current) {
    byContext.set(temperature.context, temperature);
  }

  for (const temperature of incoming ?? []) {
    const existing = byContext.get(temperature.context);

    if (
      !existing ||
      (existing.source === "suggested" && temperature.source === "recipe")
    ) {
      byContext.set(temperature.context, temperature);
    }
  }

  return [...byContext.values()].slice(0, 3);
}

function defaultMealType(category: DishCategory): RecipeDraft["mealType"] {
  switch (category) {
    case "breakfast":
      return "breakfast";
    case "desserts":
    case "appetizers":
      return "snack";
    default:
      return "lunch";
  }
}

function mergeFragment(target: Accumulated, fragment: RecipeFragment): void {
  target.description = longerText(target.description, fragment.description);
  target.prepMinutes ??= fragment.prepMinutes;
  target.cookMinutes ??= fragment.cookMinutes;
  target.waitMinutes ??= fragment.waitMinutes;

  if (target.servings === null && fragment.servings !== null) {
    target.servings = fragment.servings;
    target.servingsEstimated = fragment.servingsEstimated ?? false;
  }

  target.difficulty ??= fragment.difficulty;
  target.mealType ??= fragment.mealType;
  target.dishType ??= fragment.dishType;
  target.foodType ??= fragment.foodType;
  target.isFit ??= fragment.isFit;
  target.category ??= fragment.category;
  target.cookingMethod ??= fragment.cookingMethod;
  target.mainIngredient ??= fragment.mainIngredient;
  target.tags.push(...(fragment.tags ?? []));
  target.equipment.push(...(fragment.equipment ?? []));
  target.tips.push(...(fragment.tips ?? []));
  target.miseEnPlace = mergeMise(target.miseEnPlace, fragment.miseEnPlace);

  if (fragment.macros) {
    target.macros.kcal ??= fragment.macros.kcal;
    target.macros.protein ??= fragment.macros.protein;
    target.macros.carbs ??= fragment.macros.carbs;
    target.macros.fat ??= fragment.macros.fat;
    target.macros.totalGrams ??= fragment.macros.totalGrams;
    target.macros.basis ??= fragment.macros.basis;
  }

  // Cada paso del fragmento se mapea a su posición final para que los
  // ingredientes sigan apuntando al paso correcto al fusionar.
  const stepPositions: number[] = [];

  for (const step of fragment.steps) {
    const normalized = normalizeInstruction(step.instruction);
    const existing = target.steps.findIndex(
      (item) => normalizeInstruction(item.instruction) === normalized,
    );

    if (existing >= 0) {
      stepPositions.push(existing + 1);
      target.steps[existing] = {
        ...target.steps[existing],
        startSeconds: target.steps[existing].startSeconds ?? step.startSeconds,
        temperatures: mergeTemperatures(
          target.steps[existing].temperatures,
          step.temperatures,
        ),
      };
      continue;
    }

    target.steps.push({
      instruction: step.instruction.trim(),
      durationSeconds: step.durationSeconds,
      startSeconds: step.startSeconds,
      temperatures: mergeTemperatures([], step.temperatures),
    });
    stepPositions.push(target.steps.length);
  }

  for (const ingredient of fragment.ingredients) {
    const key = normalizeIngredientName(ingredient.name);

    if (!key) {
      continue;
    }

    const firstStep =
      ingredient.firstStep !== null && ingredient.firstStep <= fragment.steps.length
        ? (stepPositions[ingredient.firstStep - 1] ?? null)
        : null;

    const existing = target.ingredients.get(key);

    if (!existing) {
      target.ingredients.set(key, {
        ingredient: { ...ingredient, firstStep },
        order: target.ingredients.size,
      });
      continue;
    }

    const current = existing.ingredient;

    if (current.quantity === null && ingredient.quantity !== null) {
      current.quantity = ingredient.quantity;
    }

    if (current.unit === null && ingredient.unit !== null) {
      current.unit = ingredient.unit;
    }

    current.note = longerText(current.note, ingredient.note);

    if (firstStep !== null) {
      current.firstStep =
        current.firstStep === null
          ? firstStep
          : Math.min(current.firstStep, firstStep);
    }
  }
}

function finalize(
  accumulated: Accumulated,
  source: MergeSource,
): RecipeDraft | null {
  const category = accumulated.category ?? "other";
  const totalSteps = accumulated.steps.length;
  const ingredients = [...accumulated.ingredients.values()]
    .sort((a, b) => a.order - b.order)
    .map(({ ingredient }) => ({
      ...ingredient,
      firstStep:
        ingredient.firstStep !== null && ingredient.firstStep <= totalSteps
          ? ingredient.firstStep
          : null,
    }));

  const candidate = {
    title: accumulated.title.trim(),
    description: accumulated.description,
    prepMinutes: accumulated.prepMinutes,
    cookMinutes: accumulated.cookMinutes,
    waitMinutes: accumulated.waitMinutes,
    servings: accumulated.servings ?? 2,
    servingsEstimated:
      accumulated.servings === null
        ? true
        : (accumulated.servingsEstimated ?? false),
    difficulty: accumulated.difficulty ?? "medium",
    mealType: accumulated.mealType ?? defaultMealType(category),
    dishType: accumulated.dishType ?? "quick",
    foodType: accumulated.foodType,
    isFit: accumulated.isFit ?? false,
    category,
    cookingMethod: accumulated.cookingMethod ?? "other",
    mainIngredient:
      accumulated.mainIngredient?.trim() ||
      accumulated.ingredients.values().next().value?.ingredient.name ||
      accumulated.title,
    ingredients,
    steps: accumulated.steps,
    miseEnPlace: accumulated.miseEnPlace,
    tags: normalizeTags(accumulated.tags),
    equipment: normalizeEquipment(
      accumulated.equipment,
      ingredients.map((ingredient) => ingredient.name),
    ),
    tips: normalizeTips(accumulated.tips),
    macros: {
      ...accumulated.macros,
      basis: accumulated.macros.basis ?? "per100g",
      estimated: true as const,
    },
    sourceUrl: source.sourceUrl,
    sourceKind: source.sourceKind,
  };

  const parsed = recipeDraftSchema.safeParse(candidate);

  return parsed.success ? parsed.data : null;
}

/**
 * Agrupa los fragmentos que describen la misma receta, los fusiona y
 * devuelve solo los borradores que superan el esquema completo. El orden de
 * salida es el de primera aparición en la fuente.
 */
export function mergeRecipeFragments(
  fragments: RecipeFragment[],
  source: MergeSource,
): RecipeDraft[] {
  const accumulated: Accumulated[] = [];

  for (const fragment of fragments) {
    const normalizedTitle = normalizeRecipeTitle(fragment.title);

    if (!normalizedTitle) {
      continue;
    }

    let target = accumulated.find((item) =>
      titlesAreSimilar(item.normalizedTitle, normalizedTitle),
    );

    if (!target) {
      target = {
        title: fragment.title.trim(),
        normalizedTitle,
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
        ingredients: new Map(),
        steps: [],
        miseEnPlace: null,
        tags: [],
        equipment: [],
        tips: [],
        macros: {
          kcal: null,
          protein: null,
          carbs: null,
          fat: null,
          basis: null,
          totalGrams: null,
        },
      };
      accumulated.push(target);
    }

    mergeFragment(target, fragment);
  }

  return accumulated
    .map((item) => finalize(item, source))
    .filter((draft): draft is RecipeDraft => draft !== null);
}
