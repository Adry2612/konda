import type { RecipeSummary } from "@/lib/recipes/queries";

export const MEAL_SLOTS = ["breakfast", "lunch", "dinner", "snack"] as const;

export type MealSlot = (typeof MEAL_SLOTS)[number];

export type PlanEntry = {
  id: string;
  date: string;
  meal: MealSlot;
  recipe: RecipeSummary;
};

export type PlanSlot = {
  meal: MealSlot;
  entries: PlanEntry[];
};

export type PlanDay = {
  date: string;
  slots: PlanSlot[];
};

export type MealPlanError =
  | "unauthorized"
  | "invalid_input"
  | "recipe_not_found"
  | "save_failed";

export type MealPlanResult =
  | { ok: true }
  | { ok: false; error: MealPlanError };

export type PickerRecipe = {
  id: string;
  title: string;
  mealType: string;
  minutes: number | null;
};

export type PickerSearchResult =
  | { ok: true; recipes: PickerRecipe[] }
  | { ok: false; error: MealPlanError };

export type PlannerText = {
  title: string;
  weekLabel: string;
  previousWeek: string;
  nextWeek: string;
  currentWeek: string;
  today: string;
  emptySlot: string;
  minutes: (count: number) => string;
  addToSlot: (meal: string, day: string) => string;
  removeRecipe: (title: string) => string;
  mealLabels: Record<MealSlot, string>;
};

export type PlannerActions = {
  search: (query: string) => Promise<PickerSearchResult>;
  assign: (input: {
    date: string;
    meal: MealSlot;
    recipeId: string;
  }) => Promise<MealPlanResult>;
  remove: (input: { entryId: string }) => Promise<MealPlanResult>;
};

export function isMealSlot(value: unknown): value is MealSlot {
  return (
    typeof value === "string" &&
    (MEAL_SLOTS as readonly string[]).includes(value)
  );
}
