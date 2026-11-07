import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  getUser: vi.fn(),
  revalidatePath: vi.fn(),
  fetchImageCandidate: vi.fn(),
  downloadCoverImage: vi.fn(),
  upload: vi.fn(),
  remove: vi.fn(),
  updates: [] as Array<Record<string, unknown>>,
  recipe: null as { cover_path: string | null } | null,
  updateError: null as { message: string } | null,
  deleteError: null as { message: string } | null,
}));

vi.mock("@/lib/auth", () => ({ getCurrentUser: mocks.getUser }));
vi.mock("next/cache", () => ({ revalidatePath: mocks.revalidatePath }));
vi.mock("@/lib/media/search", () => ({
  fetchImageCandidate: mocks.fetchImageCandidate,
}));
vi.mock("@/lib/media/cover-storage", () => ({
  downloadCoverImage: mocks.downloadCoverImage,
}));
vi.mock("@/lib/supabase/server", () => ({
  createClient: async () => {
    const selectBuilder = {
      select: () => selectBuilder,
      eq: () => selectBuilder,
      maybeSingle: async () => ({ data: mocks.recipe, error: null }),
    };
    const updateBuilder = {
      update: (payload: Record<string, unknown>) => {
        mocks.updates.push(payload);

        return {
          eq: () => ({
            eq: async () => ({ error: mocks.updateError }),
          }),
        };
      },
    };
    const deleteBuilder = {
      delete: () => ({
        eq: () => ({
          eq: async () => ({ error: mocks.deleteError }),
        }),
      }),
    };

    return {
      from: () => ({ ...selectBuilder, ...updateBuilder, ...deleteBuilder }),
      storage: {
        from: () => ({ upload: mocks.upload, remove: mocks.remove }),
      },
    };
  },
}));

const { setRecipeCover } = await import(
  "@/app/(app)/recipes/[id]/cover-actions"
);
const { deleteRecipe } = await import("@/app/(app)/recipes/[id]/actions");

const candidate = {
  id: "candidata-1",
  imageUrl: "https://images.example.com/plato.jpg",
  author: "Ana Cocina",
  license: "by-sa",
  licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0/",
  sourceUrl: "https://example.com/plato",
};

describe("setRecipeCover", () => {
  beforeEach(() => {
    mocks.getUser.mockReset().mockResolvedValue({ id: "usuario-1" });
    mocks.revalidatePath.mockReset();
    mocks.fetchImageCandidate.mockReset().mockResolvedValue(candidate);
    mocks.downloadCoverImage.mockReset().mockResolvedValue({
      bytes: new ArrayBuffer(8),
      contentType: "image/jpeg",
      extension: "jpg",
    });
    mocks.upload.mockReset().mockResolvedValue({ error: null });
    mocks.remove.mockReset().mockResolvedValue({ error: null });
    mocks.updates.length = 0;
    mocks.recipe = { cover_path: "usuario-1/vieja.jpg" };
    mocks.updateError = null;
    mocks.deleteError = null;
  });

  it("guarda una variante de vídeo y borra la imagen de banco anterior", async () => {
    const result = await setRecipeCover("receta-1", {
      kind: "frame",
      frame: "hq2",
    });

    expect(result).toEqual({ ok: true });
    expect(mocks.updates).toEqual([
      { cover_frame: "hq2", cover_path: null, cover_credit: null },
    ]);
    expect(mocks.remove).toHaveBeenCalledWith(["usuario-1/vieja.jpg"]);
    expect(mocks.revalidatePath).toHaveBeenCalledWith("/");
    expect(mocks.revalidatePath).toHaveBeenCalledWith("/recipes/receta-1");
  });

  it("quita la portada sin borrar una imagen que no existe", async () => {
    mocks.recipe = { cover_path: null };

    const result = await setRecipeCover("receta-1", { kind: "none" });

    expect(result).toEqual({ ok: true });
    expect(mocks.updates).toEqual([
      { cover_frame: null, cover_path: null, cover_credit: null },
    ]);
    expect(mocks.remove).not.toHaveBeenCalled();
  });

  it("sube una imagen de banco y guarda su atribución", async () => {
    const result = await setRecipeCover("receta-1", {
      kind: "bank",
      candidateId: "candidata-1",
    });

    expect(result).toEqual({ ok: true });
    expect(mocks.upload).toHaveBeenCalledWith(
      "usuario-1/receta-1.jpg",
      expect.any(ArrayBuffer),
      { contentType: "image/jpeg", upsert: true },
    );
    expect(mocks.updates).toEqual([
      {
        cover_frame: null,
        cover_path: "usuario-1/receta-1.jpg",
        cover_credit: {
          author: "Ana Cocina",
          license: "by-sa",
          licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0/",
          sourceUrl: "https://example.com/plato",
        },
      },
    ]);
    expect(mocks.remove).toHaveBeenCalledWith(["usuario-1/vieja.jpg"]);
  });

  it("conserva la portada anterior si la subida falla", async () => {
    mocks.upload.mockResolvedValue({ error: { message: "sin espacio" } });

    const result = await setRecipeCover("receta-1", {
      kind: "bank",
      candidateId: "candidata-1",
    });

    expect(result).toEqual({ ok: true, warning: "cover_failed" });
    expect(mocks.updates).toEqual([]);
    expect(mocks.remove).not.toHaveBeenCalled();
  });

  it("borra la imagen subida si la fila no se puede actualizar", async () => {
    mocks.updateError = { message: "boom" };

    const result = await setRecipeCover("receta-1", {
      kind: "bank",
      candidateId: "candidata-1",
    });

    expect(result).toEqual({ ok: false, error: "save_failed" });
    expect(mocks.remove).toHaveBeenCalledWith(["usuario-1/receta-1.jpg"]);
  });

  it("no cambia nada sin sesión", async () => {
    mocks.getUser.mockResolvedValue(null);

    expect(
      await setRecipeCover("receta-1", { kind: "none" }),
    ).toEqual({ ok: false, error: "unauthorized" });
    expect(mocks.updates).toEqual([]);
  });

  it("informa si la receta no existe", async () => {
    mocks.recipe = null;

    expect(
      await setRecipeCover("receta-1", { kind: "none" }),
    ).toEqual({ ok: false, error: "not_found" });
  });

  it("rechaza un identificador de receta no válido", async () => {
    expect(
      await setRecipeCover("../otra", { kind: "none" }),
    ).toEqual({ ok: false, error: "save_failed" });
    expect(mocks.updates).toEqual([]);
  });
});

describe("deleteRecipe", () => {
  beforeEach(() => {
    mocks.getUser.mockReset().mockResolvedValue({ id: "usuario-1" });
    mocks.revalidatePath.mockReset();
    mocks.remove.mockReset().mockResolvedValue({ error: null });
    mocks.recipe = { cover_path: "usuario-1/receta-1.jpg" };
    mocks.deleteError = null;
  });

  it("borra la imagen de banco al eliminar la receta", async () => {
    expect(await deleteRecipe("receta-1")).toEqual({ ok: true });
    expect(mocks.remove).toHaveBeenCalledWith(["usuario-1/receta-1.jpg"]);
  });

  it("no borra la imagen si la receta no se elimina", async () => {
    mocks.deleteError = { message: "boom" };

    expect(await deleteRecipe("receta-1")).toEqual({ ok: false });
    expect(mocks.remove).not.toHaveBeenCalled();
  });
});
