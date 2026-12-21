import { describe, expect, it } from "vitest";
import { normalizeMiseEnPlace } from "@/lib/recipes/mise-en-place";
import type { RecipeDraft } from "@/lib/schemas/recipe";

function draft(overrides: Partial<RecipeDraft> = {}): RecipeDraft {
  return {
    title: "Tortilla",
    description: null,
    prepMinutes: 5,
    cookMinutes: 10,
    waitMinutes: null,
    servings: 2,
    servingsEstimated: false,
    difficulty: "easy",
    mealType: "lunch",
    dishType: "quick",
    foodType: null,
    isFit: false,
    category: "eggs",
    cookingMethod: "pan",
    mainIngredient: "Huevo",
    ingredients: [
      {
        name: "Huevo",
        quantity: 2,
        unit: "unidad",
        note: null,
        firstStep: 1,
      },
    ],
    steps: [
      { instruction: "Bate los huevos.", durationSeconds: null, startSeconds: null, temperatures: [] },
      { instruction: "Cuaja la tortilla.", durationSeconds: 300, startSeconds: null, temperatures: [] },
    ],
    miseEnPlace: null,
    tags: [],
    equipment: [],
    macros: {
      kcal: null,
      protein: null,
      carbs: null,
      fat: null,
      estimated: true,
      basis: "per100g",
      totalGrams: null,
    },
    sourceUrl: null,
    sourceKind: "text",
    ...overrides,
  };
}

describe("normalizeMiseEnPlace", () => {
  it("mueve un primer paso con etiqueta de mise al bloque de preparación", () => {
    const result = normalizeMiseEnPlace(
      draft({
        steps: [
          {
            instruction: "Mise en place: pela la cebolla; corta el pollo.",
            durationSeconds: null, startSeconds: null,
            temperatures: [],
          },
          { instruction: "Fríe el pollo.", durationSeconds: null, startSeconds: null, temperatures: [] },
        ],
      }),
    );

    expect(result.miseEnPlace).toEqual(["pela la cebolla", "corta el pollo"]);
    expect(result.steps.map((step) => step.instruction)).toEqual([
      "Fríe el pollo.",
    ]);
  });

  it("reconoce preparación previa y preparativos", () => {
    for (const label of ["Preparación previa", "Preparativos"]) {
      const result = normalizeMiseEnPlace(
        draft({
          steps: [
            {
              instruction: `${label}: pela las patatas.`,
              durationSeconds: null, startSeconds: null,
              temperatures: [],
            },
            { instruction: "Cuaja.", durationSeconds: null, startSeconds: null, temperatures: [] },
          ],
        }),
      );

      expect(result.miseEnPlace).toEqual(["pela las patatas"]);
      expect(result.steps).toHaveLength(1);
    }
  });

  it("reconoce preparación con dos puntos", () => {
    const result = normalizeMiseEnPlace(
      draft({
        steps: [
          {
            instruction: "Preparación: pela la cebolla.",
            durationSeconds: null, startSeconds: null,
            temperatures: [],
          },
          { instruction: "Cuaja.", durationSeconds: null, startSeconds: null, temperatures: [] },
        ],
      }),
    );

    expect(result.miseEnPlace).toEqual(["pela la cebolla"]);
    expect(result.steps).toHaveLength(1);
  });

  it("no mueve un paso normal aunque hable de preparar", () => {
    const result = normalizeMiseEnPlace(
      draft({
        steps: [
          {
            instruction: "Prepara la masa y déjala reposar.",
            durationSeconds: null, startSeconds: null,
            temperatures: [],
          },
          { instruction: "Hornea.", durationSeconds: null, startSeconds: null, temperatures: [] },
        ],
      }),
    );

    expect(result.miseEnPlace).toBeNull();
    expect(result.steps).toHaveLength(2);
  });

  it("respeta un mise en place que ya existe", () => {
    const result = normalizeMiseEnPlace(
      draft({
        miseEnPlace: ["Pela la cebolla"],
        steps: [
          {
            instruction: "Mise en place: corta el pollo.",
            durationSeconds: null, startSeconds: null,
            temperatures: [],
          },
          { instruction: "Fríe.", durationSeconds: null, startSeconds: null, temperatures: [] },
        ],
      }),
    );

    expect(result.miseEnPlace).toEqual(["Pela la cebolla"]);
    expect(result.steps).toHaveLength(2);
  });

  it("no deja una receta sin pasos", () => {
    const result = normalizeMiseEnPlace(
      draft({
        steps: [
          {
            instruction: "Mise en place: pela la cebolla.",
            durationSeconds: null, startSeconds: null,
            temperatures: [],
          },
        ],
      }),
    );

    expect(result.miseEnPlace).toBeNull();
    expect(result.steps).toHaveLength(1);
  });

  it("elimina una etiqueta vacía cuando hay más pasos", () => {
    const result = normalizeMiseEnPlace(
      draft({
        steps: [
          {
            instruction: "Mise en place",
            durationSeconds: null, startSeconds: null,
            temperatures: [],
          },
          { instruction: "Cuaja.", durationSeconds: null, startSeconds: null, temperatures: [] },
        ],
      }),
    );

    expect(result.miseEnPlace).toBeNull();
    expect(result.steps.map((step) => step.instruction)).toEqual(["Cuaja."]);
  });
});
