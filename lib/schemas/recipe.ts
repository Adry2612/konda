import { z } from "zod";
import { CHEF_CHARACTER_IDS, CHEF_MODE_IDS } from "@/lib/chef-modes/catalog";
import { DISH_CATEGORIES } from "@/lib/recipes/categories";
import { RECIPE_TAGS } from "@/lib/recipes/tags";

export const difficultySchema = z.enum(["easy", "medium", "hard"]);
export const mealTypeSchema = z.enum([
  "breakfast",
  "lunch",
  "dinner",
  "snack",
]);
export const dishTypeSchema = z.enum(["spoon", "quick", "gourmet"]);
export const foodTypeSchema = z.enum([
  "sweet",
  "savory",
  "baking",
  "sauce",
  "bread",
  "drink",
]);
export const sourceKindSchema = z.enum(["youtube", "tiktok", "instagram", "text"]);
export const dishCategorySchema = z.enum(DISH_CATEGORIES);

/**
 * Cómo se cocina el plato. `other` cubre lo que no encaja en ninguna técnica
 * y las recetas antiguas que aún no tienen clasificación.
 */
export const COOKING_METHODS = [
  "oven",
  "pan",
  "grill",
  "stew",
  "boil",
  "fry",
  "steam",
  "raw",
  "other",
] as const;

export const cookingMethodSchema = z.enum(COOKING_METHODS);
export const recipeTagSchema = z.enum(RECIPE_TAGS);
export const equipmentItemSchema = z.string().trim().min(1).max(80);
export const MAX_TIPS = 5;
export const MAX_TIP_LENGTH = 240;

/** Los consejos son auxiliares: el campo puede faltar y se normaliza después. */
export const tipsSchema = z
  .array(z.string().trim().min(1).max(MAX_TIP_LENGTH))
  .max(MAX_TIPS);

export const ingredientSchema = z.object({
  name: z.string().trim().min(1).max(120),
  quantity: z.number().nonnegative().nullable(),
  unit: z.string().trim().max(40).nullable(),
  note: z.string().trim().max(160).nullable(),
  firstStep: z.number().int().min(1).nullable(),
});

export const TEMPERATURE_CONTEXTS = [
  "oil",
  "oven",
  "internal",
  "water",
  "other",
] as const;

export const temperatureContextSchema = z.enum(TEMPERATURE_CONTEXTS);
export const temperatureSourceSchema = z.enum(["recipe", "suggested"]);

export const stepTemperatureSchema = z.object({
  celsius: z.number().min(0).max(350),
  context: temperatureContextSchema,
  source: temperatureSourceSchema,
});

export const stepTemperaturesSchema = z
  .array(stepTemperatureSchema)
  .max(3)
  .default([]);

export const miseEnPlaceSchema = z
  .array(z.string().trim().min(1).max(160))
  .max(12)
  .nullable()
  .default(null);

export const stepSchema = z.object({
  instruction: z.string().trim().min(1).max(2000),
  durationSeconds: z.number().int().positive().nullable(),
  startSeconds: z.number().int().nonnegative().nullable().default(null),
  temperatures: stepTemperaturesSchema,
});

/** Un fragmento puede no traer los campos nuevos; se completan al fusionar. */
export const fragmentStepSchema = z.object({
  instruction: z.string().trim().min(1).max(2000),
  durationSeconds: z.number().int().positive().nullable(),
  startSeconds: z.number().int().nonnegative().nullable().default(null),
  temperatures: z.array(stepTemperatureSchema).max(3).optional(),
});

/**
 * Los macros se estiman por 100 g del plato terminado. `legacy` identifica
 * los valores de borradores guardados antes de existir la base, cuya unidad
 * se desconoce y que la interfaz muestra como «valores originales».
 */
export const macroBasisSchema = z.enum(["per100g", "legacy"]);

export const macrosSchema = z.object({
  kcal: z.number().nonnegative().nullable(),
  protein: z.number().nonnegative().nullable(),
  carbs: z.number().nonnegative().nullable(),
  fat: z.number().nonnegative().nullable(),
  estimated: z.literal(true),
  basis: macroBasisSchema,
  totalGrams: z.number().positive().nullable(),
});

export const recipeDraftSchema = z.object({
  title: z.string().trim().min(2).max(160),
  description: z.string().trim().max(600).nullable(),
  prepMinutes: z.number().int().nonnegative().nullable(),
  cookMinutes: z.number().int().nonnegative().nullable(),
  waitMinutes: z.number().int().nonnegative().nullable(),
  servings: z.number().int().min(1).max(50),
  servingsEstimated: z.boolean(),
  difficulty: difficultySchema,
  mealType: mealTypeSchema,
  dishType: dishTypeSchema,
  foodType: foodTypeSchema.nullable(),
  isFit: z.boolean().default(false),
  category: dishCategorySchema,
  cookingMethod: cookingMethodSchema,
  mainIngredient: z.string().trim().min(1).max(60),
  ingredients: z.array(ingredientSchema).min(1),
  steps: z.array(stepSchema).min(1),
  miseEnPlace: miseEnPlaceSchema,
  tags: z.array(z.string().trim().min(1).max(40)).max(12).default([]),
  equipment: z.array(equipmentItemSchema).max(12).default([]),
  tips: tipsSchema.optional(),
  macros: macrosSchema,
  sourceUrl: z.url().nullable(),
  sourceKind: sourceKindSchema,
});

/** Un paso narrado por un personaje del modo, con los datos originales intactos. */
export const styledStepSchema = z.object({
  speaker: z.enum(CHEF_CHARACTER_IDS),
  instruction: z.string().trim().min(1).max(2000),
});

/**
 * Capa de presentación generada por el modo de chef. Nunca sustituye a los
 * pasos originales: se guarda aparte y solo se muestra con el modo activo.
 */
export const styledRecipeSchema = z.object({
  mode: z.enum(CHEF_MODE_IDS),
  closing: z.string().trim().min(1).max(160),
  steps: z.array(styledStepSchema).min(1),
});

/**
 * Esquema de borrador que sí conserva la narración. El esquema que ve Gemini
 * (`recipeDraftSchema`) queda sin `styled` a propósito.
 */
export const recipeDraftWithStyledSchema = recipeDraftSchema.extend({
  tips: tipsSchema.default([]),
  styled: styledRecipeSchema.nullable().default(null),
  sourceThumbnailUrl: z.url().nullable().default(null),
});

/**
 * Una receta puede venir repartida entre varios fragmentos de la misma
 * transcripción. El fragmento admite datos parciales; la fusión y la
 * validación completa ocurren en el servidor antes de la revisión.
 */
export const recipeFragmentSchema = z.object({
  title: z.string().trim().min(2).max(160),
  description: z.string().trim().max(600).nullable(),
  prepMinutes: z.number().int().nonnegative().nullable(),
  cookMinutes: z.number().int().nonnegative().nullable(),
  waitMinutes: z.number().int().nonnegative().nullable(),
  servings: z.number().int().min(1).max(50).nullable(),
  servingsEstimated: z.boolean().nullable(),
  difficulty: difficultySchema.nullable(),
  mealType: mealTypeSchema.nullable(),
  dishType: dishTypeSchema.nullable(),
  foodType: foodTypeSchema.nullable(),
  isFit: z.boolean().nullable(),
  category: dishCategorySchema.nullable(),
  cookingMethod: cookingMethodSchema.nullable(),
  mainIngredient: z.string().trim().max(60).nullable(),
  ingredients: z.array(ingredientSchema),
  steps: z.array(fragmentStepSchema),
  miseEnPlace: z.array(z.string().trim().min(1).max(160)).max(12).nullable().optional(),
  tags: z.array(z.string().trim().min(1).max(40)).max(12).default([]),
  equipment: z.array(equipmentItemSchema).max(12).default([]),
  tips: tipsSchema.optional(),
  macros: macrosSchema.nullable(),
});

export const recipeListSchema = z.object({
  recipes: z.array(recipeDraftSchema).max(12),
});

export const fragmentListSchema = z.object({
  recipes: z.array(recipeFragmentSchema).max(12),
});

export type RecipeDraft = z.infer<typeof recipeDraftSchema>;
export type RecipeDraftWithStyled = z.infer<typeof recipeDraftWithStyledSchema>;
export type StyledStep = z.infer<typeof styledStepSchema>;
export type StyledRecipe = z.infer<typeof styledRecipeSchema>;
export type RecipeFragment = z.infer<typeof recipeFragmentSchema>;
export type RecipeIngredient = z.infer<typeof ingredientSchema>;
export type RecipeStep = z.infer<typeof stepSchema>;
export type RecipeTemperature = z.infer<typeof stepTemperatureSchema>;
export type TemperatureContext = z.infer<typeof temperatureContextSchema>;
export type TemperatureSource = z.infer<typeof temperatureSourceSchema>;
export type RecipeMacros = z.infer<typeof macrosSchema>;
export type CookingMethod = z.infer<typeof cookingMethodSchema>;
export type FoodType = z.infer<typeof foodTypeSchema>;
export type MacroBasis = z.infer<typeof macroBasisSchema>;
