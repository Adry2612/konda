import { describe, expect, it } from "vitest";
import {
  mergeRecipeFragments,
  normalizeRecipeTitle,
  titlesAreSimilar,
} from "@/lib/recipes/merge";
import type { RecipeFragment } from "@/lib/schemas/recipe";

function fragment(
  title: string,
  overrides: Partial<RecipeFragment> = {},
): RecipeFragment {
  return {
    title,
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
    ...overrides,
  };
}

const source = {
  sourceUrl: "https://www.youtube.com/watch?v=abc",
  sourceKind: "youtube" as const,
};

describe("titlesAreSimilar", () => {
  it("normaliza acentos, artículos y signos", () => {
    expect(normalizeRecipeTitle("La Tortilla de Patatas")).toBe(
      "la tortilla de patatas",
    );
    expect(titlesAreSimilar("Tortilla de patatas", "la tortilla de patatas")).toBe(
      true,
    );
  });

  it("no confunde recetas con ingredientes distintos", () => {
    expect(titlesAreSimilar("Pollo al horno", "Pollo al limón")).toBe(false);
  });

  it("distingue recetas numeradas", () => {
    expect(titlesAreSimilar("Receta 1", "Receta 2")).toBe(false);
  });
});

describe("mergeRecipeFragments", () => {
  it("fusiona una receta partida en dos fragmentos", () => {
    const recipes = mergeRecipeFragments(
      [
        fragment("Tortilla de patatas", {
          ingredients: [
            {
              name: "Patatas",
              quantity: 4,
              unit: "unidad",
              note: null,
              firstStep: 1,
            },
          ],
          steps: [
            { instruction: "Pela y corta las patatas.", durationSeconds: null, startSeconds: null},
          ],
        }),
        fragment("Tortilla de patatas", {
          ingredients: [
            {
              name: "Huevos",
              quantity: 3,
              unit: "unidad",
              note: null,
              firstStep: 1,
            },
          ],
          steps: [
            { instruction: "Bate los huevos.", durationSeconds: null, startSeconds: null},
            { instruction: "Cuaja la tortilla.", durationSeconds: 300, startSeconds: null},
          ],
        }),
      ],
      source,
    );

    expect(recipes).toHaveLength(1);
    expect(recipes[0].steps.map((step) => step.instruction)).toEqual([
      "Pela y corta las patatas.",
      "Bate los huevos.",
      "Cuaja la tortilla.",
    ]);
    expect(recipes[0].ingredients.map((item) => item.firstStep)).toEqual([
      1, 2,
    ]);
    expect(recipes[0].sourceUrl).toBe(source.sourceUrl);
  });

  it("reconoce títulos parecidos como la misma receta", () => {
    const recipes = mergeRecipeFragments(
      [
        fragment("Tortilla de patatas", {
          ingredients: [
            {
              name: "Patatas",
              quantity: 4,
              unit: null,
              note: null,
              firstStep: null,
            },
          ],
          steps: [{ instruction: "Pela las patatas.", durationSeconds: null, startSeconds: null}],
        }),
        fragment("La tortilla de patatas", {
          ingredients: [
            {
              name: "Huevos",
              quantity: 3,
              unit: null,
              note: null,
              firstStep: null,
            },
          ],
          steps: [{ instruction: "Bate los huevos.", durationSeconds: null, startSeconds: null}],
        }),
      ],
      source,
    );

    expect(recipes).toHaveLength(1);
    expect(recipes[0].ingredients).toHaveLength(2);
  });

  it("mantiene separadas las recetas distintas y su orden", () => {
    const recipes = mergeRecipeFragments(
      [
        fragment("Tortilla de patatas", {
          ingredients: [
            {
              name: "Patatas",
              quantity: 4,
              unit: null,
              note: null,
              firstStep: null,
            },
          ],
          steps: [{ instruction: "Cuaja.", durationSeconds: null, startSeconds: null}],
        }),
        fragment("Ensalada César", {
          ingredients: [
            {
              name: "Lechuga",
              quantity: 1,
              unit: null,
              note: null,
              firstStep: null,
            },
          ],
          steps: [{ instruction: "Mezcla.", durationSeconds: null, startSeconds: null}],
        }),
      ],
      source,
    );

    expect(recipes.map((recipe) => recipe.title)).toEqual([
      "Tortilla de patatas",
      "Ensalada César",
    ]);
  });

  it("no duplica un ingrediente repetido y conserva la cantidad", () => {
    const recipes = mergeRecipeFragments(
      [
        fragment("Tortilla", {
          ingredients: [
            {
              name: "Patatas",
              quantity: 4,
              unit: "unidad",
              note: null,
              firstStep: null,
            },
          ],
          steps: [{ instruction: "Pela.", durationSeconds: null, startSeconds: null}],
        }),
        fragment("Tortilla", {
          ingredients: [
            {
              name: "patata",
              quantity: null,
              unit: "gramos",
              note: "en rodajas",
              firstStep: 1,
            },
          ],
          steps: [{ instruction: "Corta.", durationSeconds: null, startSeconds: null}],
        }),
      ],
      source,
    );

    expect(recipes[0].ingredients).toHaveLength(1);
    expect(recipes[0].ingredients[0]).toMatchObject({
      name: "Patatas",
      quantity: 4,
      unit: "unidad",
      note: "en rodajas",
      firstStep: 2,
    });
  });

  it("no repite pasos idénticos", () => {
    const recipes = mergeRecipeFragments(
      [
        fragment("Tortilla", {
          ingredients: [
            {
              name: "Patatas",
              quantity: 4,
              unit: null,
              note: null,
              firstStep: null,
            },
          ],
          steps: [{ instruction: "Cuaja la tortilla.", durationSeconds: null, startSeconds: null}],
        }),
        fragment("Tortilla", {
          steps: [{ instruction: "Cuaja la tortilla.", durationSeconds: null, startSeconds: null}],
        }),
      ],
      source,
    );

    expect(recipes[0].steps).toHaveLength(1);
  });

  it("descarta el fragmento que no llega a receta válida", () => {
    const recipes = mergeRecipeFragments(
      [
        fragment("Introducción del vídeo"),
        fragment("Tortilla", {
          ingredients: [
            {
              name: "Patatas",
              quantity: 4,
              unit: null,
              note: null,
              firstStep: null,
            },
          ],
          steps: [{ instruction: "Cuaja.", durationSeconds: null, startSeconds: null}],
        }),
      ],
      source,
    );

    expect(recipes.map((recipe) => recipe.title)).toEqual(["Tortilla"]);
  });

  it("completa los valores obligatorios que falten", () => {
    const [recipe] = mergeRecipeFragments(
      [
        fragment("Tortilla", {
          ingredients: [
            {
              name: "Patatas",
              quantity: 4,
              unit: null,
              note: null,
              firstStep: null,
            },
          ],
          steps: [{ instruction: "Cuaja.", durationSeconds: null, startSeconds: null}],
        }),
      ],
      { sourceUrl: null, sourceKind: "text" },
    );

    expect(recipe).toMatchObject({
      difficulty: "medium",
      mealType: "lunch",
      dishType: "quick",
      category: "other",
      cookingMethod: "other",
      servings: 2,
      servingsEstimated: true,
      waitMinutes: null,
      macros: { basis: "per100g", totalGrams: null, estimated: true },
      sourceUrl: null,
      sourceKind: "text",
    });
  });

  it("toma del primer fragmento con dato la espera, los comensales y la clasificación", () => {    const [recipe] = mergeRecipeFragments(
      [
        fragment("Pollo al horno", {
          waitMinutes: 60,
          servings: 2,
          servingsEstimated: false,
          cookingMethod: "oven",
          mainIngredient: "Pollo",
          ingredients: [
            {
              name: "Pollo",
              quantity: 1,
              unit: "kg",
              note: null,
              firstStep: null,
            },
          ],
          steps: [{ instruction: "Hornea.", durationSeconds: null, startSeconds: null}],
          macros: {
            kcal: 150,
            protein: 20,
            carbs: 2,
            fat: 7,
            estimated: true,
            basis: "per100g",
            totalGrams: 1000,
          },
        }),
        fragment("Pollo al horno", {
          waitMinutes: 120,
          servings: 6,
          servingsEstimated: false,
          cookingMethod: "pan",
          mainIngredient: "Ternera",
          macros: {
            kcal: 300,
            protein: 10,
            carbs: 9,
            fat: 12,
            estimated: true,
            basis: "per100g",
            totalGrams: 500,
          },
        }),
      ],
      source,
    );

    expect(recipe).toMatchObject({
      waitMinutes: 60,
      servings: 2,
      servingsEstimated: false,
      cookingMethod: "oven",
      mainIngredient: "Pollo",
      macros: {
        kcal: 150,
        protein: 20,
        totalGrams: 1000,
        basis: "per100g",
      },
    });
  });

  it("une etiquetas y utensilios sin duplicados ni ingredientes", () => {
    const [recipe] = mergeRecipeFragments(
      [
        fragment("Pollo al horno", {
          tags: ["quick", "cena"],
          equipment: ["Sartén", "Sal"],
          ingredients: [
            {
              name: "Sal",
              quantity: null,
              unit: null,
              note: null,
              firstStep: null,
            },
          ],
          steps: [{ instruction: "Hornea.", durationSeconds: null, startSeconds: null}],
        }),
        fragment("Pollo al horno", {
          tags: ["quick", "vegetarian"],
          equipment: ["sartén", "Batidora"],
        }),
      ],
      source,
    );

    expect(recipe.tags).toEqual(["quick", "vegetarian"]);
    expect(recipe.equipment).toEqual(["Sartén", "Batidora"]);
  });

  it("fusiona el mise en place sin duplicados y conserva el orden", () => {
    const [recipe] = mergeRecipeFragments(
      [
        fragment("Tortilla", {
          miseEnPlace: ["Pela las patatas", "Bate los huevos"],
          ingredients: [
            {
              name: "Patatas",
              quantity: 4,
              unit: null,
              note: null,
              firstStep: null,
            },
          ],
          steps: [{ instruction: "Cuaja.", durationSeconds: null, startSeconds: null}],
        }),
        fragment("Tortilla", {
          miseEnPlace: ["pela las patatas", "Calienta el aceite"],
        }),
      ],
      source,
    );

    expect(recipe.miseEnPlace).toEqual([
      "Pela las patatas",
      "Bate los huevos",
      "Calienta el aceite",
    ]);
  });

  it("prioriza la temperatura de la receta sobre la sugerida", () => {
    const [recipe] = mergeRecipeFragments(
      [
        fragment("Pollo", {
          ingredients: [
            {
              name: "Pollo",
              quantity: 1,
              unit: "kg",
              note: null,
              firstStep: 1,
            },
          ],
          steps: [
            {
              instruction: "Fríe el pollo.",
              durationSeconds: null, startSeconds: null,
              temperatures: [
                { celsius: 170, context: "oil", source: "suggested" },
                { celsius: 70, context: "internal", source: "suggested" },
              ],
            },
          ],
        }),
        fragment("Pollo", {
          steps: [
            {
              instruction: "Fríe el pollo.",
              durationSeconds: null, startSeconds: null,
              temperatures: [
                { celsius: 180, context: "oil", source: "recipe" },
                { celsius: 200, context: "oven", source: "recipe" },
              ],
            },
          ],
        }),
      ],
      source,
    );

    expect(recipe.steps[0].temperatures).toEqual([
      { celsius: 180, context: "oil", source: "recipe" },
      { celsius: 70, context: "internal", source: "suggested" },
      { celsius: 200, context: "oven", source: "recipe" },
    ]);
  });
});
