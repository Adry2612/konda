import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  from: vi.fn(),
}));

vi.mock("@/lib/supabase/server", () => ({
  createClient: async () => ({ from: mocks.from }),
}));

const { listRecentRecipes } = await import("@/lib/recipes/queries");

function row(id: string, title: string) {
  return {
    id,
    title,
    description: null,
    prep_minutes: 5,
    cook_minutes: 10,
    wait_minutes: null,
    servings: 2,
    servings_estimated: false,
    difficulty: "easy",
    meal_type: "dinner",
    dish_type: "quick",
    category: "eggs",
    cooking_method: null,
    main_ingredient: null,
    equipment: null,
    macros: null,
    tags: [],
    source_url: null,
    source_kind: "text",
    cover_frame: null,
    cover_path: null,
    cover_credit: null,
    styled: null,
    mise_en_place: null,
    tips: null,
    created_at: "2026-11-10T10:00:00.000Z",
  };
}

function chain(result: { data: unknown; error: unknown }) {
  const limit = vi.fn(async () => result);
  const order = vi.fn(() => ({ limit }));
  const select = vi.fn(() => ({ order }));

  return { select, order, limit };
}

describe("recetas recientes", () => {
  beforeEach(() => {
    mocks.from.mockReset();
  });

  it("pide las recetas más nuevas con el límite indicado", async () => {
    const query = chain({
      data: [row("r2", "Ensalada"), row("r1", "Guiso")],
      error: null,
    });
    mocks.from.mockReturnValue(query);

    const recipes = await listRecentRecipes(6);

    expect(query.order).toHaveBeenCalledWith("created_at", {
      ascending: false,
    });
    expect(query.limit).toHaveBeenCalledWith(6);
    expect(recipes.map((recipe) => recipe.title)).toEqual([
      "Ensalada",
      "Guiso",
    ]);
  });

  it("acota el límite entre 1 y 24", async () => {
    const query = chain({ data: [], error: null });
    mocks.from.mockReturnValue(query);

    await listRecentRecipes(100);
    expect(query.limit).toHaveBeenLastCalledWith(24);

    await listRecentRecipes(0);
    expect(query.limit).toHaveBeenLastCalledWith(1);
  });

  it("devuelve una lista vacía si falla la lectura", async () => {
    mocks.from.mockReturnValue(
      chain({ data: null, error: { message: "boom" } }),
    );

    await expect(listRecentRecipes()).resolves.toEqual([]);
  });
});
