import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  from: vi.fn(),
  user: vi.fn(),
  revalidate: vi.fn(),
}));

vi.mock("@/lib/auth", () => ({ getCurrentUser: mocks.user }));
vi.mock("@/lib/supabase/server", () => ({
  createClient: async () => ({ from: mocks.from }),
}));
vi.mock("next/cache", () => ({ revalidatePath: mocks.revalidate }));
vi.mock("@/lib/recipes/queries", () => ({
  listRecipes: vi.fn(async () => []),
}));

const { assignRecipeToSlot, removeRecipeFromSlot } = await import(
  "@/app/(app)/meal-plan-actions"
);

const entry = {
  date: "2026-11-17",
  meal: "lunch" as const,
  recipeId: "11111111-1111-4111-8111-111111111111",
};

function recipeLookup(result: { data: unknown; error: unknown }) {
  const maybeSingle = vi.fn(async () => result);
  const eq = vi.fn(() => ({ maybeSingle }));
  const select = vi.fn(() => ({ eq }));

  return { select, eq, maybeSingle };
}

function insertResult(result: { error: unknown }) {
  return vi.fn(async () => result);
}

describe("acciones del plan semanal", () => {
  beforeEach(() => {
    mocks.from.mockReset();
    mocks.user.mockReset();
    mocks.revalidate.mockReset();
    mocks.user.mockResolvedValue({ id: "user-1" });
  });

  it("guarda una receta propia en el hueco y revalida Inicio", async () => {
    const lookup = recipeLookup({ data: { id: entry.recipeId }, error: null });
    const insert = insertResult({ error: null });
    mocks.from.mockImplementation((table: string) =>
      table === "recipes" ? lookup : { insert },
    );

    const result = await assignRecipeToSlot(entry);

    expect(result).toEqual({ ok: true });
    expect(lookup.eq).toHaveBeenCalledWith("id", entry.recipeId);
    expect(insert).toHaveBeenCalledWith({
      user_id: "user-1",
      plan_date: entry.date,
      meal: entry.meal,
      recipe_id: entry.recipeId,
    });
    expect(mocks.revalidate).toHaveBeenCalledWith("/");
  });

  it("trata el duplicado como éxito idempotente", async () => {
    mocks.from.mockImplementation((table: string) =>
      table === "recipes"
        ? recipeLookup({ data: { id: entry.recipeId }, error: null })
        : { insert: insertResult({ error: { code: "23505" } }) },
    );

    const result = await assignRecipeToSlot(entry);

    expect(result).toEqual({ ok: true });
    expect(mocks.revalidate).toHaveBeenCalledWith("/");
  });

  it("rechaza una receta que no existe o es de otra cuenta", async () => {
    const insert = insertResult({ error: null });
    mocks.from.mockImplementation((table: string) =>
      table === "recipes"
        ? recipeLookup({ data: null, error: null })
        : { insert },
    );

    const result = await assignRecipeToSlot(entry);

    expect(result).toEqual({ ok: false, error: "recipe_not_found" });
    expect(insert).not.toHaveBeenCalled();
  });

  it("devuelve error de guardado sin revalidar cuando falla la inserción", async () => {
    mocks.from.mockImplementation((table: string) =>
      table === "recipes"
        ? recipeLookup({ data: { id: entry.recipeId }, error: null })
        : { insert: insertResult({ error: { code: "42501" } }) },
    );

    const result = await assignRecipeToSlot(entry);

    expect(result).toEqual({ ok: false, error: "save_failed" });
    expect(mocks.revalidate).not.toHaveBeenCalled();
  });

  it("exige sesión para asignar y para retirar", async () => {
    mocks.user.mockResolvedValue(null);

    await expect(assignRecipeToSlot(entry)).resolves.toEqual({
      ok: false,
      error: "unauthorized",
    });
    await expect(
      removeRecipeFromSlot({ entryId: entry.recipeId }),
    ).resolves.toEqual({ ok: false, error: "unauthorized" });
  });

  it("valida el identificador antes de tocar la base", async () => {
    const result = await assignRecipeToSlot({
      ...entry,
      recipeId: "no-es-un-uuid",
    });

    expect(result).toEqual({ ok: false, error: "invalid_input" });
    expect(mocks.from).not.toHaveBeenCalled();
  });

  it("retira una entrada del plan", async () => {
    const eq = vi.fn(async () => ({ error: null }));
    const remove = vi.fn(() => ({ eq }));
    mocks.from.mockReturnValue({ delete: remove });

    const result = await removeRecipeFromSlot({ entryId: entry.recipeId });

    expect(result).toEqual({ ok: true });
    expect(remove).toHaveBeenCalled();
    expect(eq).toHaveBeenCalledWith("id", entry.recipeId);
    expect(mocks.revalidate).toHaveBeenCalledWith("/");
  });
});
