export const DISH_CATEGORIES = [
  "rice",
  "pasta",
  "meat",
  "fish",
  "vegetables",
  "legumes",
  "soups",
  "eggs",
  "salads",
  "sauces",
  "desserts",
  "breakfast",
  "appetizers",
  "other",
] as const;

export type DishCategory = (typeof DISH_CATEGORIES)[number];
