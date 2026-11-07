import { beforeEach, describe, expect, it, vi } from "vitest";

type QueryChain = {
  eq: ReturnType<typeof vi.fn>;
  order: ReturnType<typeof vi.fn>;
  maybeSingle: ReturnType<typeof vi.fn>;
  then: (resolve: (value: unknown) => unknown) => Promise<unknown>;
};

const mocks = vi.hoisted(() => {
  const chain = {} as QueryChain;

  chain.eq = vi.fn(() => chain);
  chain.order = vi.fn();
  chain.maybeSingle = vi.fn();
  chain.then = (resolve: (value: unknown) => unknown) =>
    Promise.resolve({ data: null, error: null, count: 0 }).then(resolve);

  return {
    chain,
    from: vi.fn(),
    select: vi.fn(() => chain),
  };
});

vi.mock("@/lib/supabase/server", () => ({
  createClient: async () => ({ from: mocks.from }),
}));

const { countPendingRecipes, getPendingRecipe, listPendingRecipes } =
  await import("@/lib/pending/queries");

describe("consultas de recetas pendientes", () => {
  beforeEach(() => {
    process.env.NEXT_PUBLIC_SUPABASE_URL = "https://demo.supabase.co";
    mocks.from.mockReset().mockReturnValue({ select: mocks.select });
    mocks.chain.eq.mockClear();
    mocks.chain.order = vi.fn();
    mocks.chain.maybeSingle = vi.fn();
    mocks.chain.then = (resolve: (value: unknown) => unknown) =>
      Promise.resolve({ data: null, error: null, count: 0 }).then(resolve);
  });

  it("lista solo las pendientes y resuelve su portada", async () => {
    mocks.chain.order = vi.fn().mockResolvedValue({
      data: [
        {
          id: "p1",
          title_guess: "Tortilla",
          source_name: "recetas.md",
          cover_path: "usuario-1/pending/p1.jpg",
          created_at: "2026-11-07T10:00:00.000Z",
        },
      ],
      error: null,
    });

    const result = await listPendingRecipes();

    expect(result).toEqual([
      {
        id: "p1",
        title: "Tortilla",
        sourceName: "recetas.md",
        coverUrl:
          "https://demo.supabase.co/storage/v1/object/public/recipe-covers/usuario-1/pending/p1.jpg",
        createdAt: "2026-11-07T10:00:00.000Z",
      },
    ]);
    expect(mocks.chain.eq).toHaveBeenCalledWith("status", "pending");
  });

  it("cuenta las pendientes", async () => {
    mocks.chain.then = (resolve: (value: unknown) => unknown) =>
      Promise.resolve({ count: 3, error: null }).then(resolve);

    expect(await countPendingRecipes()).toBe(3);
  });

  it("devuelve null si la pendiente no existe o es de otra cuenta", async () => {
    mocks.chain.maybeSingle = vi
      .fn()
      .mockResolvedValue({ data: null, error: null });

    expect(await getPendingRecipe("ajena")).toBeNull();
  });

  it("devuelve el detalle de una pendiente propia", async () => {
    mocks.chain.maybeSingle = vi.fn().mockResolvedValue({
      data: {
        id: "p1",
        title_guess: "Tortilla",
        source_name: "recetas.md",
        body: "# Tortilla\nIngredientes.",
        cover_path: null,
        created_at: "2026-11-07T10:00:00.000Z",
      },
      error: null,
    });

    const result = await getPendingRecipe("p1");

    expect(result).toMatchObject({
      id: "p1",
      title: "Tortilla",
      body: "# Tortilla\nIngredientes.",
      coverUrl: null,
    });
  });
});
