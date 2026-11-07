import {
  DISH_CATEGORIES,
  type DishCategory,
} from "@/lib/recipes/categories";
import type { RecipeSummary } from "@/lib/recipes/queries";

export type RecipeGroup = {
  category: DishCategory;
  recipes: RecipeSummary[];
};

/**
 * Agrupa por categoría en el orden fijo del recetario y omite los grupos
 * vacíos.
 */
export function groupRecipesByCategory(
  recipes: RecipeSummary[],
): RecipeGroup[] {
  const buckets = new Map<DishCategory, RecipeSummary[]>();

  for (const recipe of recipes) {
    const current = buckets.get(recipe.category) ?? [];
    current.push(recipe);
    buckets.set(recipe.category, current);
  }

  return DISH_CATEGORIES.flatMap((category) => {
    const group = buckets.get(category);

    return group ? [{ category, recipes: group }] : [];
  });
}
