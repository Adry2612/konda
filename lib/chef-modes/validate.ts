import {
  getChefCharacter,
  type ChefModeId,
} from "@/lib/chef-modes/catalog";
import {
  styledRecipeSchema,
  type RecipeStep,
  type StyledRecipe,
  type StyledStep,
} from "@/lib/schemas/recipe";

const NUMBER = /\d+(?:[.,]\d+)?/g;

function numericTokens(text: string): string[] {
  return (text.match(NUMBER) ?? []).map((token) => token.replace(",", "."));
}

/** Todos los números del original deben seguir presentes en el paso narrado. */
export function preservesNumbers(original: string, styled: string): boolean {
  const styledTokens = new Set(numericTokens(styled));

  return numericTokens(original).every((token) => styledTokens.has(token));
}

/**
 * Acepta la narración si respeta la estructura y los datos originales. Un paso
 * que pierde un número vuelve al texto original, pero la narración de los demás
 * se conserva para no perder el modo entero por un detalle.
 */
export function validateStyledRecipe(
  raw: unknown,
  originalSteps: Array<Pick<RecipeStep, "instruction" | "durationSeconds">>,
  mode: ChefModeId,
): StyledRecipe | null {
  const parsed = styledRecipeSchema.safeParse(raw);

  if (!parsed.success) {
    return null;
  }

  const styled = parsed.data;

  if (styled.mode !== mode || styled.steps.length !== originalSteps.length) {
    return null;
  }

  if (
    styled.steps.some((step) => getChefCharacter(mode, step.speaker) === null)
  ) {
    return null;
  }

  const steps: StyledStep[] = styled.steps.map((step, index) => {
    const original = originalSteps[index].instruction;

    if (!preservesNumbers(original, step.instruction)) {
      return { speaker: step.speaker, instruction: original };
    }

    return step;
  });

  return { mode: styled.mode, closing: styled.closing, steps };
}
