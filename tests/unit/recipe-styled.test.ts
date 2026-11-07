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

const { getRecipe, parseStyledRecipe } = await import(
  "@/lib/recipes/queries"
);

const styled = {
  mode: "bear",
  closing: "¡Servicio!",
  steps: [{ speaker: "carmy", instruction: "Calienta el caldo." }],
};

function row(overrides: Record<string, unknown> = {}) {
  return {
    id: "r1",
    title: "Ramen de miso",
    description: null,
    prep_minutes: 10,
    cook_minutes: 20,
    wait_minutes: null,
    servings: 2,
    servings_estimated: false,
    difficulty: "easy",
    meal_type: "dinner",
    dish_type: "quick",
    category: "soups",
    cooking_method: "stew",
    main_ingredient: "Miso",
    equipment: [],
    macros: null,
    tags: [],
    source_url: null,
    source_kind: "text",
    cover_frame: null,
    cover_path: null,
    cover_credit: null,
    styled,
    created_at: "2026-01-01T00:00:00.000Z",
    recipe_ingredients: [],
    recipe_steps: [],
    ...overrides,
  };
}

describe("parseStyledRecipe", () => {
  it("acepta una narración válida", () => {
    expect(parseStyledRecipe(styled)).toEqual(styled);
  });

  it.each([null, undefined, "no es json", { mode: "bear" }])(
    "devuelve null para %s",
    (value) => {
      expect(parseStyledRecipe(value)).toBeNull();
    },
  );
});

describe("getRecipe con narración", () => {
  beforeEach(() => {
    mocks.maybeSingle.mockReset();
  });

  it("lee la narración guardada", async () => {
    mocks.maybeSingle.mockResolvedValue({ data: row(), error: null });

    const recipe = await getRecipe("r1");

    expect(recipe?.styled).toEqual(styled);
  });

  it("tolera una receta sin narración", async () => {
    mocks.maybeSingle.mockResolvedValue({
      data: row({ styled: null }),
      error: null,
    });

    expect((await getRecipe("r1"))?.styled).toBeNull();
  });

  it("tolera una columna ausente en recetas antiguas", async () => {
    const legacy = row();
    delete (legacy as { styled?: unknown }).styled;
    mocks.maybeSingle.mockResolvedValue({ data: legacy, error: null });

    expect((await getRecipe("r1"))?.styled).toBeNull();
  });

  it("descarta una narración corrupta", async () => {
    mocks.maybeSingle.mockResolvedValue({
      data: row({ styled: { mode: "bear", closing: "" } }),
      error: null,
    });

    expect((await getRecipe("r1"))?.styled).toBeNull();
  });
});
