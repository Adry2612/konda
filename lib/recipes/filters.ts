export const MEAL_TYPES = [
  "breakfast",
  "lunch",
  "dinner",
  "snack",
] as const;

export const DISH_TYPES = ["spoon", "quick", "gourmet"] as const;

export const FOOD_TYPES = [
  "sweet",
  "savory",
  "baking",
  "sauce",
  "bread",
  "drink",
] as const;

import {
  DISH_CATEGORIES,
  type DishCategory,
} from "@/lib/recipes/categories";

export { DISH_CATEGORIES };
export type { DishCategory };

export const MAX_MINUTES_OPTIONS = [15, 30, 45, 60] as const;

export type MealType = (typeof MEAL_TYPES)[number];
export type DishType = (typeof DISH_TYPES)[number];
export type FoodType = (typeof FOOD_TYPES)[number];
export type MaxMinutes = (typeof MAX_MINUTES_OPTIONS)[number];

export type LibraryFilters = {
  search: string;
  mealType: MealType | null;
  dishType: DishType | null;
  foodType: FoodType | null;
  isFit: boolean;
  category: DishCategory | null;
  maxMinutes: MaxMinutes | null;
};

type RawParams = Record<string, string | string[] | undefined>;

function first(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

function isMealType(value: string | undefined): value is MealType {
  return !!value && (MEAL_TYPES as readonly string[]).includes(value);
}

function isDishType(value: string | undefined): value is DishType {
  return !!value && (DISH_TYPES as readonly string[]).includes(value);
}

function isFoodType(value: string | undefined): value is FoodType {
  return !!value && (FOOD_TYPES as readonly string[]).includes(value);
}

function isDishCategory(value: string | undefined): value is DishCategory {
  return !!value && (DISH_CATEGORIES as readonly string[]).includes(value);
}

function isMaxMinutes(value: number): value is MaxMinutes {
  return (MAX_MINUTES_OPTIONS as readonly number[]).includes(value);
}

export function parseLibraryFilters(params: RawParams): LibraryFilters {
  const search = (first(params.q) ?? "").trim().slice(0, 120);
  const meal = first(params.meal);
  const dish = first(params.dish);
  const food = first(params.food);
  const category = first(params.category);
  const max = Number(first(params.max));
  const fit = first(params.fit);

  return {
    search,
    mealType: isMealType(meal) ? meal : null,
    dishType: isDishType(dish) ? dish : null,
    foodType: isFoodType(food) ? food : null,
    isFit: fit === "1",
    category: isDishCategory(category) ? category : null,
    maxMinutes: Number.isFinite(max) && isMaxMinutes(max) ? max : null,
  };
}

export function filtersToParams(filters: LibraryFilters): URLSearchParams {
  const params = new URLSearchParams();

  if (filters.search) params.set("q", filters.search);
  if (filters.mealType) params.set("meal", filters.mealType);
  if (filters.dishType) params.set("dish", filters.dishType);
  if (filters.foodType) params.set("food", filters.foodType);
  if (filters.isFit) params.set("fit", "1");
  if (filters.category) params.set("category", filters.category);
  if (filters.maxMinutes) params.set("max", String(filters.maxMinutes));

  return params;
}

export function hasActiveFilters(filters: LibraryFilters): boolean {
  return Boolean(
    filters.search ||
      filters.mealType ||
      filters.dishType ||
      filters.foodType ||
      filters.isFit ||
      filters.category ||
      filters.maxMinutes,
  );
}
