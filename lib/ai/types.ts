import type { RecipeDraft, RecipeFragment, StyledRecipe } from "@/lib/schemas/recipe";
import type { DishProfile } from "@/lib/pairings/schema";
import type { ChefModeId } from "@/lib/chef-modes/catalog";
import type { SocialPlatform } from "@/lib/ingestion/source";

export type ExtractInput =
  | { kind: "youtube"; url: string }
  | { kind: "social"; platform: SocialPlatform; url: string }
  | { kind: "text"; text: string };

export type NarrationInput = {
  recipe: Pick<RecipeDraft, "title" | "steps">;
  mode: ChefModeId;
};

export type TranscriptionInput = {
  data: Uint8Array;
  mimeType: string;
};

export type SubstitutionInput = {
  recipeTitle: string;
  missing: string[];
  available: string[];
};

export type Substitution = {
  ingredient: string;
  substitute: string;
  reason: string;
};

export type PairingProfileInput = {
  recipe: {
    title: string;
    description: string | null;
    ingredients: string[];
    steps: string[];
    cookingMethod: string | null;
    category: string;
    mainIngredient: string | null;
    mealType: string;
  };
};

export type AiOperation = "validate" | "extract" | "substitutions" | "pairings";

export interface AiProvider {
  readonly id: string;
  validateKey(apiKey: string): Promise<void>;
  extractRecipes(input: ExtractInput, apiKey: string): Promise<RecipeDraft[]>;
  extractRecipeFragments(
    input: ExtractInput,
    apiKey: string,
  ): Promise<RecipeFragment[]>;
  suggestSubstitutions(
    input: SubstitutionInput,
    apiKey: string,
  ): Promise<Substitution[]>;
  inferPairingProfile(
    input: PairingProfileInput,
    apiKey: string,
  ): Promise<DishProfile>;
  narrateRecipe(
    input: NarrationInput,
    apiKey: string,
  ): Promise<StyledRecipe>;
  transcribeMedia(
    input: TranscriptionInput,
    apiKey: string,
  ): Promise<string>;
}
