import type { AiProvider, ExtractInput } from "@/lib/ai/types";
import type { RecipeDraft, RecipeFragment } from "@/lib/schemas/recipe";

function exampleRecipe(input: ExtractInput): RecipeDraft {
  return {
    title: "Receta de ejemplo",
    description: null,
    prepMinutes: 5,
    cookMinutes: 10,
    waitMinutes: null,
    servings: 2,
    servingsEstimated: false,
    difficulty: "easy",
    mealType: "lunch",
    dishType: "quick",
    foodType: "savory",
    isFit: false,
    category: "other",
    cookingMethod: "pan",
    mainIngredient: "Ingrediente",
    ingredients: [
      {
        name: "Ingrediente",
        quantity: 1,
        unit: "unidad",
        note: null,
        firstStep: 1,
      },
    ],
    steps: [
      {
        instruction: "Mezcla y sirve.",
        durationSeconds: null,
        startSeconds: null,
        temperatures: [],
      },
    ],
    miseEnPlace: null,
    tags: ["quick"],
    equipment: ["Bol"],
    macros: {
      kcal: null,
      protein: null,
      carbs: null,
      fat: null,
      estimated: true,
      basis: "per100g",
      totalGrams: null,
    },
    sourceUrl: input.kind === "text" ? null : input.url,
    sourceKind: input.kind === "social" ? input.platform : input.kind,
  };
}

/**
 * Implementación ficticia usada como ejemplo en docs/ai-provider.md.
 * No se registra en el registro real ni se ejecuta en producción.
 */
export function createExampleProvider(): AiProvider {
  return {
    id: "example",

    async validateKey(apiKey: string): Promise<void> {
      if (!apiKey.startsWith("demo_")) {
        throw new Error("Clave de ejemplo inválida");
      }
    },

    async extractRecipes(input: ExtractInput): Promise<RecipeDraft[]> {
      return [exampleRecipe(input)];
    },

    async extractRecipeFragments(): Promise<RecipeFragment[]> {
      return [
        {
          title: "Receta de ejemplo",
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
          ingredients: [],
          steps: [],
          tags: [],
          equipment: [],
          macros: null,
        },
      ];
    },

    async narrateRecipe(input) {
      return {
        mode: input.mode,
        closing: "¡Servicio listo!",
        steps: input.recipe.steps.map((step) => ({
          speaker: "sydney" as const,
          instruction: step.instruction,
        })),
      };
    },

    async transcribeMedia() {
      return "Transcripción de ejemplo con ingredientes y pasos.";
    },

    async suggestSubstitutions() {
      return [];
    },

    async inferPairingProfile() {
      return {
        weight: 2,
        fat: 2,
        acidity: 2,
        sweetness: 2,
        spice: 2,
        umami: 2,
        smoke: 2,
        salt: 2,
        sauce: false,
        protein: "none" as const,
        course: "main" as const,
        temperature: "hot" as const,
        cuisine: null,
      };
    },
  };
}
