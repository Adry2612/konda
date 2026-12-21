import { describe, expect, it } from "vitest";
import {
  recipeDraftSchema,
  recipeDraftWithStyledSchema,
} from "@/lib/schemas/recipe";
import { withNormalizedTips } from "@/lib/recipes/tips";

const validDraft = {
  title: "Ramen de miso",
  description: "Caldo profundo con fideos frescos.",
  prepMinutes: 20,
  cookMinutes: 35,
  waitMinutes: 480,
  servings: 4,
  servingsEstimated: false,
  difficulty: "medium",
  mealType: "dinner",
  dishType: "spoon",
  foodType: "savory",
  isFit: false,
  category: "soups",
  cookingMethod: "stew",
  mainIngredient: "Miso",
  ingredients: [
    { name: "Pasta de miso", quantity: 2, unit: "cucharadas", note: null, firstStep: 2 },
    { name: "Cebollino", quantity: null, unit: null, note: "al gusto", firstStep: null },
  ],
  steps: [
    { instruction: "Calienta el caldo sin llevarlo a ebullición.", durationSeconds: 600 },
    { instruction: "Añade la pasta de miso fuera del fuego.", durationSeconds: null },
  ],
  macros: {
    kcal: 120,
    protein: 6,
    carbs: 10,
    fat: 4,
    estimated: true,
    basis: "per100g",
    totalGrams: 1200,
  },
  sourceUrl: "https://www.youtube.com/watch?v=abc123",
  sourceKind: "youtube",
};

describe("RecipeDraft", () => {
  it("acepta un borrador completo", () => {
    const result = recipeDraftSchema.safeParse(validDraft);

    expect(result.success).toBe(true);
  });

  it("rechaza una receta sin ingredientes", () => {
    const result = recipeDraftSchema.safeParse({
      ...validDraft,
      ingredients: [],
    });

    expect(result.success).toBe(false);
  });

  it("rechaza una receta sin pasos", () => {
    const result = recipeDraftSchema.safeParse({ ...validDraft, steps: [] });

    expect(result.success).toBe(false);
  });

  it("rechaza una dificultad fuera del enum", () => {
    const result = recipeDraftSchema.safeParse({
      ...validDraft,
      difficulty: "imposible",
    });

    expect(result.success).toBe(false);
  });

  it("rechaza cantidades que no son números", () => {
    const result = recipeDraftSchema.safeParse({
      ...validDraft,
      ingredients: [
        { name: "Sal", quantity: "una pizca", unit: null, note: null, firstStep: 1 },
      ],
    });

    expect(result.success).toBe(false);
  });

  it("acepta ingredientes sin cantidad marcados al gusto", () => {
    const result = recipeDraftSchema.safeParse({
      ...validDraft,
      ingredients: [
        { name: "Pimienta", quantity: null, unit: null, note: "al gusto", firstStep: null },
      ],
    });

    expect(result.success).toBe(true);
  });

  it("exige que los macros se declaren como estimados", () => {
    const result = recipeDraftSchema.safeParse({
      ...validDraft,
      macros: { ...validDraft.macros, estimated: false },
    });

    expect(result.success).toBe(false);
  });

  it("rechaza duraciones no positivas", () => {
    const result = recipeDraftSchema.safeParse({
      ...validDraft,
      steps: [
        { instruction: "Reposa la masa.", durationSeconds: 0 },
      ],
    });

    expect(result.success).toBe(false);
  });

  it("rechaza una categoría fuera de la lista", () => {
    expect(
      recipeDraftSchema.safeParse({ ...validDraft, category: "pizza" }).success,
    ).toBe(false);
  });

  it("rechaza un tipo de comida fuera de la lista", () => {
    expect(
      recipeDraftSchema.safeParse({ ...validDraft, foodType: "picante" })
        .success,
    ).toBe(false);
  });

  it("acepta una receta sin tipo de comida y la deja sin marcar fit", () => {
    const result = recipeDraftSchema.safeParse({
      ...validDraft,
      foodType: null,
    });

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.foodType).toBeNull();
      expect(result.data.isFit).toBe(false);
    }
  });

  it("acepta una receta marcada como fit", () => {
    const result = recipeDraftSchema.safeParse({ ...validDraft, isFit: true });

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.isFit).toBe(true);
    }
  });

  it("rechaza un paso de ingrediente menor que uno", () => {
    const result = recipeDraftSchema.safeParse({
      ...validDraft,
      ingredients: [
        { name: "Sal", quantity: null, unit: null, note: null, firstStep: 0 },
      ],
    });

    expect(result.success).toBe(false);
  });

  it("exige macros estimados en el borrador", () => {
    expect(
      recipeDraftSchema.safeParse({ ...validDraft, macros: null }).success,
    ).toBe(false);
  });

  it("exige una URL válida cuando la fuente es un vídeo", () => {
    const result = recipeDraftSchema.safeParse({
      ...validDraft,
      sourceUrl: "no-es-una-url",
    });

    expect(result.success).toBe(false);
  });

  it("acepta macros sin peso total y deja las vistas por ración y total sin datos", () => {
    const result = recipeDraftSchema.safeParse({
      ...validDraft,
      macros: { ...validDraft.macros, totalGrams: null },
    });

    expect(result.success).toBe(true);
  });

  it("exige el peso total del plato en el objeto de macros", () => {
    const withoutTotal = {
      ...validDraft.macros,
    } as Record<string, unknown>;
    delete withoutTotal.totalGrams;

    expect(
      recipeDraftSchema.safeParse({ ...validDraft, macros: withoutTotal })
        .success,
    ).toBe(false);
  });

  it.each([0, 51, 2.5])("rechaza comensales fuera de rango: %s", (servings) => {
    expect(
      recipeDraftSchema.safeParse({ ...validDraft, servings }).success,
    ).toBe(false);
  });

  it("rechaza un tipo de cocinado desconocido", () => {
    expect(
      recipeDraftSchema.safeParse({
        ...validDraft,
        cookingMethod: "microondas",
      }).success,
    ).toBe(false);
  });

  it("acepta etiquetas curadas y utensilios en el borrador", () => {
    const result = recipeDraftSchema.safeParse({
      ...validDraft,
      tags: ["quick", "vegetarian"],
      equipment: ["Sartén grande", "Batidora"],
    });

    expect(result.success).toBe(true);
  });

  it("acepta mise en place y temperaturas válidas", () => {
    const result = recipeDraftSchema.safeParse({
      ...validDraft,
      miseEnPlace: ["Pela y corta la cebolla", "Calienta el caldo"],
      steps: [
        {
          instruction: "Fríe la cebolla.",
          durationSeconds: 300,
          temperatures: [
            { celsius: 180, context: "oil", source: "recipe" },
            { celsius: 75, context: "internal", source: "suggested" },
          ],
        },
        validDraft.steps[1],
      ],
    });

    expect(result.success).toBe(true);
  });

  it("rellena mise y temperaturas cuando faltan", () => {
    const result = recipeDraftSchema.safeParse(validDraft);

    expect(result.success).toBe(true);

    if (result.success) {
      expect(result.data.miseEnPlace).toBeNull();
      expect(result.data.steps[0].temperatures).toEqual([]);
    }
  });

  it("rechaza más de doce tareas de mise en place", () => {
    const result = recipeDraftSchema.safeParse({
      ...validDraft,
      miseEnPlace: Array.from({ length: 13 }, (_, index) => `Tarea ${index}`),
    });

    expect(result.success).toBe(false);
  });

  it("rechaza una tarea de mise en place demasiado larga", () => {
    const result = recipeDraftSchema.safeParse({
      ...validDraft,
      miseEnPlace: ["a".repeat(161)],
    });

    expect(result.success).toBe(false);
  });

  it.each([-1, 351])(
    "rechaza una temperatura fuera de rango: %s",
    (celsius) => {
      const result = recipeDraftSchema.safeParse({
        ...validDraft,
        steps: [
          {
            instruction: "Fríe.",
            durationSeconds: null,
            temperatures: [{ celsius, context: "oil", source: "recipe" }],
          },
        ],
      });

      expect(result.success).toBe(false);
    },
  );

  it("rechaza un contexto de temperatura desconocido", () => {
    const result = recipeDraftSchema.safeParse({
      ...validDraft,
      steps: [
        {
          instruction: "Fríe.",
          durationSeconds: null,
          temperatures: [
            { celsius: 180, context: "microondas", source: "recipe" },
          ],
        },
      ],
    });

    expect(result.success).toBe(false);
  });

  it("rechaza más de tres temperaturas en un paso", () => {
    const result = recipeDraftSchema.safeParse({
      ...validDraft,
      steps: [
        {
          instruction: "Fríe.",
          durationSeconds: null,
          temperatures: [
            { celsius: 180, context: "oil", source: "recipe" },
            { celsius: 200, context: "oven", source: "recipe" },
            { celsius: 75, context: "internal", source: "recipe" },
            { celsius: 100, context: "water", source: "recipe" },
          ],
        },
      ],
    });

    expect(result.success).toBe(false);
  });

  it("acepta consejos y rellena una lista vacía cuando faltan", () => {
    const withTips = recipeDraftWithStyledSchema.safeParse({
      ...validDraft,
      tips: ["No amases de más."],
    });
    const withoutTips = recipeDraftWithStyledSchema.safeParse(validDraft);

    expect(withTips.success && withTips.data.tips).toEqual([
      "No amases de más.",
    ]);
    expect(withoutTips.success && withoutTips.data.tips).toEqual([]);
  });

  it("normaliza consejos inválidos a lista vacía sin invalidar la receta", () => {
    const result = recipeDraftSchema.safeParse(
      withNormalizedTips({
        ...validDraft,
        tips: "esto no es una lista",
      }),
    );

    expect(result.success).toBe(true);
    expect(result.success && result.data.tips).toEqual([]);
  });
});
