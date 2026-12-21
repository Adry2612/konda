"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import type {
  MealPlanResult,
  PickerSearchResult,
} from "@/lib/meal-planner/types";
import { activeMinutes } from "@/lib/recipes/time";
import { listRecipes } from "@/lib/recipes/queries";
import { createClient } from "@/lib/supabase/server";

const assignSchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  meal: z.enum(["breakfast", "lunch", "dinner", "snack"]),
  recipeId: z.string().uuid(),
});

const removeSchema = z.object({
  entryId: z.string().uuid(),
});

export async function assignRecipeToSlot(input: {
  date: string;
  meal: string;
  recipeId: string;
}): Promise<MealPlanResult> {
  const user = await getCurrentUser();

  if (!user) {
    return { ok: false, error: "unauthorized" };
  }

  const parsed = assignSchema.safeParse(input);

  if (!parsed.success) {
    return { ok: false, error: "invalid_input" };
  }

  const supabase = await createClient();
  const { data: recipe, error: recipeError } = await supabase
    .from("recipes")
    .select("id")
    .eq("id", parsed.data.recipeId)
    .maybeSingle();

  if (recipeError) {
    return { ok: false, error: "save_failed" };
  }

  if (!recipe) {
    return { ok: false, error: "recipe_not_found" };
  }

  const { error } = await supabase.from("meal_plan_entries").insert({
    user_id: user.id,
    plan_date: parsed.data.date,
    meal: parsed.data.meal,
    recipe_id: parsed.data.recipeId,
  });

  // Repetir la misma receta en el mismo hueco es idempotente.
  if (error && error.code !== "23505") {
    return { ok: false, error: "save_failed" };
  }

  revalidatePath("/");

  return { ok: true };
}

export async function removeRecipeFromSlot(input: {
  entryId: string;
}): Promise<MealPlanResult> {
  const user = await getCurrentUser();

  if (!user) {
    return { ok: false, error: "unauthorized" };
  }

  const parsed = removeSchema.safeParse(input);

  if (!parsed.success) {
    return { ok: false, error: "invalid_input" };
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("meal_plan_entries")
    .delete()
    .eq("id", parsed.data.entryId);

  if (error) {
    return { ok: false, error: "save_failed" };
  }

  revalidatePath("/");

  return { ok: true };
}

export async function searchRecipesForPicker(
  query: string,
): Promise<PickerSearchResult> {
  const user = await getCurrentUser();

  if (!user) {
    return { ok: false, error: "unauthorized" };
  }

  const search = typeof query === "string" ? query.trim().slice(0, 120) : "";
  const recipes = await listRecipes({
    search,
    mealType: null,
    dishType: null,
    foodType: null,
    isFit: false,
    category: null,
    maxMinutes: null,
  });

  return {
    ok: true,
    recipes: recipes.slice(0, 20).map((recipe) => ({
      id: recipe.id,
      title: recipe.title,
      mealType: recipe.mealType,
      minutes: activeMinutes(recipe),
    })),
  };
}
