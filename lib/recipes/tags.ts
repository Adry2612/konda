/**
 * Vocabulario cerrado de etiquetas que aportan algo al cocinar. La extracción
 * solo puede elegir de esta lista; el resto de etiquetas se descarta.
 */
export const RECIPE_TAGS = [
  "quick",
  "budget",
  "vegetarian",
  "vegan",
  "gluten-free",
  "lactose-free",
  "spicy",
  "sweet",
  "batch-cooking",
  "meal-prep",
] as const;

export type RecipeTag = (typeof RECIPE_TAGS)[number];

const MAX_TAGS = 4;

export function isRecipeTag(value: unknown): value is RecipeTag {
  return (
    typeof value === "string" &&
    (RECIPE_TAGS as readonly string[]).includes(value)
  );
}

/** Descarta etiquetas desconocidas, quita duplicados y recorta a cuatro. */
export function normalizeTags(values: unknown): RecipeTag[] {
  if (!Array.isArray(values)) {
    return [];
  }

  const tags: RecipeTag[] = [];

  for (const value of values) {
    if (!isRecipeTag(value) || tags.includes(value)) {
      continue;
    }

    tags.push(value);

    if (tags.length >= MAX_TAGS) {
      break;
    }
  }

  return tags;
}
