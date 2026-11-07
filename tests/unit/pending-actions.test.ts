import { beforeEach, describe, expect, it, vi } from "vitest";

type QueryChain = {
  eq: ReturnType<typeof vi.fn>;
  maybeSingle: ReturnType<typeof vi.fn>;
  then: (resolve: (value: unknown) => unknown) => Promise<unknown>;
};

const mocks = vi.hoisted(() => {
  const selectChain = {} as QueryChain;
  const updateChain = {} as QueryChain;

  selectChain.eq = vi.fn(() => selectChain);
  selectChain.maybeSingle = vi.fn();
  updateChain.eq = vi.fn(() => updateChain);
  updateChain.then = (resolve: (value: unknown) => unknown) =>
    Promise.resolve({ error: null }).then(resolve);

  return {
    getUser: vi.fn(),
    from: vi.fn(),
    select: vi.fn(() => selectChain),
    update: vi.fn(() => updateChain),
    selectChain,
    updateChain,
    removePendingCover: vi.fn(),
    revalidatePath: vi.fn(),
  };
});

vi.mock("@/lib/auth", () => ({ getCurrentUser: mocks.getUser }));
vi.mock("@/lib/supabase/server", () => ({
  createClient: async () => ({
    from: mocks.from,
    storage: { from: () => ({ remove: vi.fn() }) },
  }),
}));
vi.mock("@/lib/media/pending-cover", () => ({
  removePendingCover: mocks.removePendingCover,
}));
vi.mock("next/cache", () => ({ revalidatePath: mocks.revalidatePath }));

const { discardPendingRecipe } = await import(
  "@/app/(app)/recipes/pending/actions"
);

describe("discardPendingRecipe", () => {
  beforeEach(() => {
    mocks.getUser.mockReset().mockResolvedValue({ id: "usuario-1" });
    mocks.from.mockReset().mockReturnValue({
      select: mocks.select,
      update: mocks.update,
    });
    mocks.selectChain.eq.mockClear();
    mocks.selectChain.maybeSingle = vi.fn();
    mocks.updateChain.eq.mockClear();
    mocks.updateChain.then = (resolve: (value: unknown) => unknown) =>
      Promise.resolve({ error: null }).then(resolve);
    mocks.removePendingCover.mockReset().mockResolvedValue(undefined);
    mocks.revalidatePath.mockReset();
  });

  it("descarta una pendiente propia y limpia su portada", async () => {
    mocks.selectChain.maybeSingle.mockResolvedValue({
      data: { id: "p1", cover_path: "usuario-1/pending/p1.jpg" },
      error: null,
    });

    expect(await discardPendingRecipe("p1")).toEqual({ ok: true });
    expect(mocks.removePendingCover).toHaveBeenCalledWith(
      expect.anything(),
      "usuario-1/pending/p1.jpg",
    );
    expect(mocks.update).toHaveBeenCalledWith({
      status: "discarded",
      cover_path: null,
      recipe_id: null,
    });
  });

  it("no descarta una pendiente ajena o inexistente", async () => {
    mocks.selectChain.maybeSingle.mockResolvedValue({
      data: null,
      error: null,
    });

    expect(await discardPendingRecipe("ajena")).toEqual({
      ok: false,
      error: "not_found",
    });
    expect(mocks.update).not.toHaveBeenCalled();
  });

  it("no descarta sin sesión", async () => {
    mocks.getUser.mockResolvedValue(null);

    expect(await discardPendingRecipe("p1")).toEqual({
      ok: false,
      error: "unauthorized",
    });
    expect(mocks.from).not.toHaveBeenCalled();
  });

  it("informa de un fallo al actualizar", async () => {
    mocks.selectChain.maybeSingle.mockResolvedValue({
      data: { id: "p1", cover_path: null },
      error: null,
    });
    mocks.updateChain.then = (resolve: (value: unknown) => unknown) =>
      Promise.resolve({ error: { message: "boom" } }).then(resolve);

    expect(await discardPendingRecipe("p1")).toEqual({
      ok: false,
      error: "failed",
    });
  });
});
