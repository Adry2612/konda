import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  from: vi.fn(),
}));

vi.mock("@/lib/supabase/server", () => ({
  createClient: async () => ({ from: mocks.from }),
}));

const { listIngredientHistory } = await import(
  "@/lib/ingredients/queries"
);

function table(data: unknown) {
  return {
    select: () => ({
      limit: async () => ({ data, error: null }),
    }),
  };
}

describe("historial de ingredientes", () => {
  beforeEach(() => {
    mocks.from.mockReset();
  });

  it("deduplica despensa y recetas por nombre normalizado", async () => {
    mocks.from.mockImplementation((name: string) =>
      name === "pantry_items"
        ? table([
            { name: "Tomates", normalized_name: "tomate" },
            { name: "Garbanzos", normalized_name: "garbanzo" },
          ])
        : table([
            { name: "tomate", normalized_name: "tomate" },
            { name: "Cebolla", normalized_name: "cebolla" },
          ]),
    );

    const result = await listIngredientHistory();

    expect(result).toEqual([
      { name: "Tomates", normalizedName: "tomate" },
      { name: "Garbanzos", normalizedName: "garbanzo" },
      { name: "Cebolla", normalizedName: "cebolla" },
    ]);
  });

  it("normaliza cuando falta la columna normalizada", async () => {
    mocks.from.mockImplementation((name: string) =>
      name === "pantry_items"
        ? table([{ name: "Huevos", normalized_name: "" }])
        : table([]),
    );

    const result = await listIngredientHistory();

    expect(result).toEqual([{ name: "Huevos", normalizedName: "huevo" }]);
  });

  it("devuelve una lista vacía si no hay datos", async () => {
    mocks.from.mockImplementation(() => table(null));

    await expect(listIngredientHistory()).resolves.toEqual([]);
  });
});
