import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  maybeSingle: vi.fn(),
}));

vi.mock("@/lib/supabase/server", () => ({
  createClient: async () => ({
    from: () => ({
      select: () => ({
        eq: () => ({ maybeSingle: mocks.maybeSingle }),
      }),
    }),
  }),
}));

const { getRecipe, parseTemperatures } = await import(
  "@/lib/recipes/queries"
);

const baseRow = {
  id: "r1",
  title: "Tortilla",
  description: null,
  prep_minutes: 10,
  cook_minutes: 20,
  wait_minutes: null,
  servings: 2,
  servings_estimated: false,
  difficulty: "easy",
  meal_type: "lunch",
  dish_type: "quick",
  category: "eggs",
  cooking_method: "pan",
  main_ingredient: "Huevo",
  equipment: [],
  macros: null,
  tags: [],
  source_url: null,
  source_kind: "text",
  cover_frame: null,
  cover_path: null,
  cover_credit: null,
  styled: null,
  created_at: "2026-01-01T00:00:00.000Z",
  recipe_ingredients: [
    {
      id: "i1",
      position: 0,
      name: "huevo",
      quantity: 2,
      unit: "unidad",
      note: null,
      first_step: 1,
    },
  ],
  recipe_steps: [
    {
      id: "s1",
      position: 0,
      instruction: "Cuaja la tortilla.",
      duration_seconds: null,
    },
  ],
};

describe("getRecipe · compatibilidad", () => {
  beforeEach(() => {
    mocks.maybeSingle.mockReset();
  });

  it("una receta antigua devuelve mise null y temperaturas vacías", async () => {
    mocks.maybeSingle.mockResolvedValue({ data: baseRow, error: null });

    const recipe = await getRecipe("r1");

    expect(recipe?.miseEnPlace).toBeNull();
    expect(recipe?.steps[0].temperatures).toEqual([]);
  });

  it("reclasifica un primer paso de mise en place de una receta antigua", async () => {
    mocks.maybeSingle.mockResolvedValue({
      data: {
        ...baseRow,
        recipe_steps: [
          {
            id: "s1",
            position: 0,
            instruction: "Mise en place: pela la cebolla; corta el pollo.",
            duration_seconds: null,
          },
          {
            id: "s2",
            position: 1,
            instruction: "Fríe el pollo.",
            duration_seconds: null,
          },
        ],
      },
      error: null,
    });

    const recipe = await getRecipe("r1");

    expect(recipe?.miseEnPlace).toEqual([
      "pela la cebolla",
      "corta el pollo",
    ]);
    expect(recipe?.steps.map((step) => step.instruction)).toEqual([
      "Fríe el pollo.",
    ]);
  });

  it("lee el mise y las temperaturas de una receta nueva", async () => {
    mocks.maybeSingle.mockResolvedValue({
      data: {
        ...baseRow,
        mise_en_place: ["Pela la cebolla"],
        recipe_steps: [
          {
            ...baseRow.recipe_steps[0],
            temperatures: [
              { celsius: 180, context: "oil", source: "recipe" },
              { celsius: 75, context: "internal", source: "suggested" },
            ],
          },
        ],
      },
      error: null,
    });

    const recipe = await getRecipe("r1");

    expect(recipe?.miseEnPlace).toEqual(["Pela la cebolla"]);
    expect(recipe?.steps[0].temperatures).toEqual([
      { celsius: 180, context: "oil", source: "recipe" },
      { celsius: 75, context: "internal", source: "suggested" },
    ]);
  });
});

describe("parseTemperatures", () => {
  it("descarta los valores corruptos sin romper la lista", () => {
    expect(
      parseTemperatures([
        { celsius: 180, context: "oil", source: "recipe" },
        { celsius: 500, context: "oil", source: "recipe" },
        { celsius: "mucho", context: "oven", source: "recipe" },
        null,
      ]),
    ).toEqual([{ celsius: 180, context: "oil", source: "recipe" }]);
  });

  it("devuelve una lista vacía si el valor no es un array", () => {
    expect(parseTemperatures("no-es-array")).toEqual([]);
    expect(parseTemperatures(null)).toEqual([]);
  });
});
