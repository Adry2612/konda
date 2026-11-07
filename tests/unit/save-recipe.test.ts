import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => {
  const eq = vi.fn();
  eq.mockReturnValue({ eq });

  return {
    rpc: vi.fn(),
    getUser: vi.fn(),
    revalidatePath: vi.fn(),
    fetchImageCandidate: vi.fn(),
    downloadCoverImage: vi.fn(),
    from: vi.fn(),
    update: vi.fn(),
    select: vi.fn(),
    pendingEq: vi.fn(),
    maybeSingle: vi.fn(),
    eq,
    upload: vi.fn(),
    remove: vi.fn(),
    move: vi.fn(),
  };
});

vi.mock("@/lib/auth", () => ({ getCurrentUser: mocks.getUser }));
vi.mock("@/lib/supabase/server", () => ({
  createClient: async () => ({
    rpc: mocks.rpc,
    from: mocks.from,
    storage: {
      from: () => ({
        upload: mocks.upload,
        remove: mocks.remove,
        move: mocks.move,
      }),
    },
  }),
}));
vi.mock("next/cache", () => ({ revalidatePath: mocks.revalidatePath }));
vi.mock("@/lib/media/search", () => ({
  fetchImageCandidate: mocks.fetchImageCandidate,
}));
vi.mock("@/lib/media/cover-storage", () => ({
  downloadCoverImage: mocks.downloadCoverImage,
}));

const { saveRecipeDraft } = await import(
  "@/app/(app)/recipes/new/actions"
);

const draft = {
  title: "Tortilla de patatas",
  description: null,
  prepMinutes: 10,
  cookMinutes: 20,
  waitMinutes: null,
  servings: 4,
  servingsEstimated: false,
  difficulty: "easy",
  mealType: "lunch",
  dishType: "quick",
  category: "eggs",
  cookingMethod: "pan",
  mainIngredient: "Patata",
  tags: ["quick"],
  equipment: ["Sartén"],
  ingredients: [
    { name: "tomates", quantity: 2, unit: "unidad", note: null, firstStep: 1 },
    { name: "sal", quantity: null, unit: null, note: "al gusto", firstStep: 9 },
  ],
  steps: [{ instruction: "Cuaja la tortilla.", durationSeconds: 300 }],
  macros: {
    kcal: 150,
    protein: 8,
    carbs: 12,
    fat: 9,
    estimated: true,
    basis: "per100g",
    totalGrams: 650,
  },
  sourceUrl: "https://youtu.be/abc",
  sourceKind: "youtube",
};

describe("saveRecipeDraft", () => {
  beforeEach(() => {
    mocks.rpc.mockReset();
    mocks.getUser.mockReset().mockResolvedValue({ id: "usuario-1" });
    mocks.revalidatePath.mockReset();
    mocks.fetchImageCandidate.mockReset();
    mocks.downloadCoverImage.mockReset();
    mocks.from.mockReset().mockReturnValue({
      update: mocks.update,
      select: mocks.select,
    });
    mocks.update.mockReset().mockReturnValue({ eq: mocks.eq });
    mocks.eq.mockReset().mockReturnValue({ eq: mocks.eq });
    mocks.select.mockReset().mockReturnValue({ eq: mocks.pendingEq });
    mocks.pendingEq.mockReset().mockReturnValue({
      eq: mocks.pendingEq,
      maybeSingle: mocks.maybeSingle,
    });
    mocks.maybeSingle.mockReset().mockResolvedValue({ data: null, error: null });
    mocks.upload.mockReset().mockResolvedValue({ error: null });
    mocks.remove.mockReset().mockResolvedValue({ error: null });
    mocks.move.mockReset().mockResolvedValue({ error: null });
  });

  it("rechaza un borrador inválido sin llamar a la base de datos", async () => {
    const result = await saveRecipeDraft({ ...draft, steps: [] });

    expect(result).toEqual({ ok: false, error: "invalid_draft" });
    expect(mocks.rpc).not.toHaveBeenCalled();
  });

  it("normaliza los ingredientes y llama a la función transaccional", async () => {
    mocks.rpc.mockResolvedValue({ data: "receta-1", error: null });

    const result = await saveRecipeDraft(draft);

    expect(result).toEqual({ ok: true, id: "receta-1" });
    expect(mocks.rpc).toHaveBeenCalledOnce();

    const [fn, args] = mocks.rpc.mock.calls[0] as [
      string,
      {
        payload: {
          category: string;
          waitMinutes: number | null;
          servings: number;
          servingsEstimated: boolean;
          cookingMethod: string;
          mainIngredient: string;
          tags: string[];
          equipment: string[];
          miseEnPlace: string[] | null;
          steps: Array<{
            instruction: string;
            temperatures: Array<{
              celsius: number;
              context: string;
              source: string;
            }>;
          }>;
          ingredients: Array<{
            name: string;
            normalizedName: string;
            firstStep: number | null;
          }>;
        };
      },
    ];

    expect(fn).toBe("create_recipe");
    expect(args.payload.category).toBe("eggs");
    expect(args.payload.miseEnPlace).toBeNull();
    expect(args.payload.steps[0].temperatures).toEqual([]);
    expect(args.payload.waitMinutes).toBeNull();
    expect(args.payload.servings).toBe(4);
    expect(args.payload.servingsEstimated).toBe(false);
    expect(args.payload.cookingMethod).toBe("pan");
    expect(args.payload.mainIngredient).toBe("Patata");
    expect(args.payload.tags).toEqual(["quick"]);
    expect(args.payload.equipment).toEqual(["Sartén"]);
    expect(args.payload.ingredients.map((item) => item.normalizedName)).toEqual(
      ["tomate", "sal"],
    );
    expect(args.payload.ingredients.map((item) => item.name)).toEqual([
      "Tomates",
      "Sal",
    ]);
    expect(args.payload.ingredients.map((item) => item.firstStep)).toEqual([
      1,
      null,
    ]);
  });

  it("transporta el mise en place y las temperaturas al payload", async () => {
    mocks.rpc.mockResolvedValue({ data: "receta-3", error: null });

    const withPrep = {
      ...draft,
      miseEnPlace: ["Pela la cebolla"],
      steps: [
        {
          instruction: "Fríe la cebolla.",
          durationSeconds: 300,
          temperatures: [
            { celsius: 180, context: "oil", source: "recipe" },
          ],
        },
      ],
    };

    const result = await saveRecipeDraft(withPrep);

    expect(result).toEqual({ ok: true, id: "receta-3" });

    const [, args] = mocks.rpc.mock.calls[0] as [
      string,
      {
        payload: {
          miseEnPlace: string[] | null;
          steps: Array<{
            temperatures: Array<{
              celsius: number;
              context: string;
              source: string;
            }>;
          }>;
        };
      },
    ];

    expect(args.payload.miseEnPlace).toEqual(["Pela la cebolla"]);
    expect(args.payload.steps[0].temperatures).toEqual([
      { celsius: 180, context: "oil", source: "recipe" },
    ]);
  });

  it("guarda un borrador antiguo con valores por defecto", async () => {
    mocks.rpc.mockResolvedValue({ data: "receta-2", error: null });

    const legacy = {
      ...draft,
      category: undefined,
      tags: undefined,
      equipment: undefined,
      waitMinutes: undefined,
      servings: undefined,
      servingsEstimated: undefined,
      cookingMethod: undefined,
      mainIngredient: undefined,
      macros: undefined,
      ingredients: draft.ingredients.map(({ name, quantity, unit, note }) => ({
        name,
        quantity,
        unit,
        note,
      })),
    };

    const result = await saveRecipeDraft(legacy);

    expect(result).toEqual({ ok: true, id: "receta-2" });

    const [, args] = mocks.rpc.mock.calls[0] as [
      string,
      {
        payload: {
          category: string;
          waitMinutes: number | null;
          servings: number;
          servingsEstimated: boolean;
          cookingMethod: string;
          mainIngredient: string;
          tags: string[];
          equipment: string[];
          macros: { basis: string; totalGrams: number | null };
          ingredients: Array<{ firstStep: number | null }>;
        };
      },
    ];

    expect(args.payload.category).toBe("other");
    expect(args.payload.waitMinutes).toBeNull();
    expect(args.payload.servings).toBe(2);
    expect(args.payload.servingsEstimated).toBe(true);
    expect(args.payload.cookingMethod).toBe("other");
    expect(args.payload.mainIngredient).toBe("Tomates");
    expect(args.payload.tags).toEqual([]);
    expect(args.payload.equipment).toEqual([]);
    expect(args.payload.macros).toMatchObject({
      basis: "per100g",
      totalGrams: null,
    });
    expect(args.payload.ingredients.map((item) => item.firstStep)).toEqual([
      null,
      null,
    ]);
  });

  it("conserva macros antiguas sin base como valores originales", async () => {
    mocks.rpc.mockResolvedValue({ data: "receta-3", error: null });

    const result = await saveRecipeDraft({
      ...draft,
      macros: { kcal: 300, protein: 18, carbs: 12, fat: 20, estimated: true },
    });

    expect(result).toEqual({ ok: true, id: "receta-3" });

    const [, args] = mocks.rpc.mock.calls[0] as [
      string,
      { payload: { macros: { basis: string; kcal: number } } },
    ];

    expect(args.payload.macros).toMatchObject({
      basis: "legacy",
      kcal: 300,
    });
  });

  it("descarta etiquetas libres y utensilios que son ingredientes", async () => {
    mocks.rpc.mockResolvedValue({ data: "receta-4", error: null });

    const result = await saveRecipeDraft({
      ...draft,
      tags: ["quick", "cena"],
      equipment: ["Tomates", "Sartén"],
    });

    expect(result).toEqual({ ok: true, id: "receta-4" });

    const [, args] = mocks.rpc.mock.calls[0] as [
      string,
      { payload: { tags: string[]; equipment: string[] } },
    ];

    expect(args.payload.tags).toEqual(["quick"]);
    expect(args.payload.equipment).toEqual(["Sartén"]);
  });

  it("informa de un fallo de base de datos", async () => {
    mocks.rpc.mockResolvedValue({ data: null, error: { message: "boom" } });

    const result = await saveRecipeDraft(draft);

    expect(result).toEqual({ ok: false, error: "save_failed" });
    expect(mocks.revalidatePath).not.toHaveBeenCalled();
  });

  it("no guarda sin sesión", async () => {
    mocks.getUser.mockResolvedValue(null);

    const result = await saveRecipeDraft(draft);

    expect(result).toEqual({ ok: false, error: "save_failed" });
    expect(mocks.rpc).not.toHaveBeenCalled();
  });

  it("guarda la variante elegida de un vídeo sin subir imágenes", async () => {
    mocks.rpc.mockResolvedValue({ data: "receta-video", error: null });

    const result = await saveRecipeDraft(draft, {
      kind: "frame",
      frame: "hq2",
    });

    expect(result).toEqual({ ok: true, id: "receta-video" });

    const [, args] = mocks.rpc.mock.calls[0] as [
      string,
      { payload: { coverFrame: string | null } },
    ];

    expect(args.payload.coverFrame).toBe("hq2");
    expect(mocks.upload).not.toHaveBeenCalled();
    expect(mocks.update).not.toHaveBeenCalled();
  });

  it("sube una imagen de banco y guarda su atribución", async () => {
    mocks.rpc.mockResolvedValue({ data: "receta-banco", error: null });
    mocks.fetchImageCandidate.mockResolvedValue({
      id: "candidata-1",
      imageUrl: "https://images.example.com/plato.jpg",
      author: "Ana Cocina",
      license: "by-sa",
      licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0/",
      sourceUrl: "https://example.com/plato",
    });
    mocks.downloadCoverImage.mockResolvedValue({
      bytes: new ArrayBuffer(8),
      contentType: "image/jpeg",
      extension: "jpg",
    });

    const result = await saveRecipeDraft(draft, {
      kind: "bank",
      candidateId: "candidata-1",
    });

    expect(result).toEqual({ ok: true, id: "receta-banco" });
    expect(mocks.upload).toHaveBeenCalledWith(
      "usuario-1/receta-banco.jpg",
      expect.any(ArrayBuffer),
      { contentType: "image/jpeg", upsert: true },
    );
    expect(mocks.update).toHaveBeenCalledWith({
      cover_frame: null,
      cover_path: "usuario-1/receta-banco.jpg",
      cover_credit: {
        author: "Ana Cocina",
        license: "by-sa",
        licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0/",
        sourceUrl: "https://example.com/plato",
      },
    });
  });

  it("guarda la receta sin portada si la subida falla", async () => {
    mocks.rpc.mockResolvedValue({ data: "receta-sin-portada", error: null });
    mocks.fetchImageCandidate.mockResolvedValue({
      id: "candidata-1",
      imageUrl: "https://images.example.com/plato.jpg",
    });
    mocks.downloadCoverImage.mockResolvedValue({
      bytes: new ArrayBuffer(8),
      contentType: "image/jpeg",
      extension: "jpg",
    });
    mocks.upload.mockResolvedValue({ error: { message: "sin espacio" } });

    const result = await saveRecipeDraft(draft, {
      kind: "bank",
      candidateId: "candidata-1",
    });

    expect(result).toEqual({
      ok: true,
      id: "receta-sin-portada",
      coverWarning: true,
    });
    expect(mocks.update).not.toHaveBeenCalled();
  });

  it("guarda la receta sin portada si la imagen no se puede descargar", async () => {
    mocks.rpc.mockResolvedValue({ data: "receta-sin-imagen", error: null });
    mocks.fetchImageCandidate.mockResolvedValue({
      id: "candidata-1",
      imageUrl: "https://images.example.com/plato.jpg",
    });
    mocks.downloadCoverImage.mockResolvedValue(null);

    const result = await saveRecipeDraft(draft, {
      kind: "bank",
      candidateId: "candidata-1",
    });

    expect(result).toEqual({
      ok: true,
      id: "receta-sin-imagen",
      coverWarning: true,
    });
    expect(mocks.upload).not.toHaveBeenCalled();
  });

  it("guarda la miniatura de una fuente social como portada", async () => {
    mocks.rpc.mockResolvedValue({ data: "receta-social", error: null });
    mocks.downloadCoverImage.mockResolvedValue({
      bytes: new ArrayBuffer(8),
      contentType: "image/jpeg",
      extension: "jpg",
    });

    const result = await saveRecipeDraft({
      ...draft,
      sourceKind: "tiktok",
      sourceUrl: "https://www.tiktok.com/@chef/video/123",
      sourceThumbnailUrl:
        "https://p16-common-sign.tiktokcdn-eu.com/foto.jpg",
    });

    expect(result).toEqual({ ok: true, id: "receta-social" });
    expect(mocks.downloadCoverImage).toHaveBeenCalledWith(
      "https://p16-common-sign.tiktokcdn-eu.com/foto.jpg",
    );
    expect(mocks.upload).toHaveBeenCalledWith(
      "usuario-1/receta-social.jpg",
      expect.any(ArrayBuffer),
      { contentType: "image/jpeg", upsert: true },
    );
    expect(mocks.update).toHaveBeenCalledWith({
      cover_frame: null,
      cover_path: "usuario-1/receta-social.jpg",
      cover_credit: null,
    });
  });

  it("no descarga una miniatura social de un host no permitido", async () => {
    mocks.rpc.mockResolvedValue({ data: "receta-social", error: null });

    const result = await saveRecipeDraft({
      ...draft,
      sourceKind: "instagram",
      sourceUrl: "https://www.instagram.com/reel/Cx3fO5WoWo5/",
      sourceThumbnailUrl: "https://evil.example.com/foto.jpg",
    });

    expect(result).toEqual({ ok: true, id: "receta-social" });
    expect(mocks.downloadCoverImage).not.toHaveBeenCalled();
    expect(mocks.upload).not.toHaveBeenCalled();
    expect(mocks.update).not.toHaveBeenCalled();
  });

  it("guarda sin portada si la miniatura social no se puede descargar", async () => {
    mocks.rpc.mockResolvedValue({ data: "receta-social", error: null });
    mocks.downloadCoverImage.mockResolvedValue(null);

    const result = await saveRecipeDraft({
      ...draft,
      sourceKind: "tiktok",
      sourceUrl: "https://www.tiktok.com/@chef/video/123",
      sourceThumbnailUrl: "https://p16-sign.tiktokcdn.com/foto.jpg",
    });

    expect(result).toEqual({ ok: true, id: "receta-social" });
    expect(mocks.upload).not.toHaveBeenCalled();
    expect(mocks.update).not.toHaveBeenCalled();
  });

  it("guarda la receta si la descarga de la miniatura lanza un error", async () => {
    mocks.rpc.mockResolvedValue({ data: "receta-social", error: null });
    mocks.downloadCoverImage.mockRejectedValue(new Error("sin red"));

    const result = await saveRecipeDraft({
      ...draft,
      sourceKind: "tiktok",
      sourceUrl: "https://www.tiktok.com/@chef/video/123",
      sourceThumbnailUrl: "https://p16-sign.tiktokcdn.com/foto.jpg",
    });

    expect(result).toEqual({ ok: true, id: "receta-social" });
    expect(mocks.upload).not.toHaveBeenCalled();
    expect(mocks.update).not.toHaveBeenCalled();
  });

  it("guarda la receta si la subida de la miniatura lanza un error", async () => {
    mocks.rpc.mockResolvedValue({ data: "receta-social", error: null });
    mocks.downloadCoverImage.mockResolvedValue({
      bytes: new ArrayBuffer(8),
      contentType: "image/jpeg",
      extension: "jpg",
    });
    mocks.upload.mockRejectedValue(new Error("sin espacio"));

    const result = await saveRecipeDraft({
      ...draft,
      sourceKind: "tiktok",
      sourceUrl: "https://www.tiktok.com/@chef/video/123",
      sourceThumbnailUrl: "https://p16-sign.tiktokcdn.com/foto.jpg",
    });

    expect(result).toEqual({ ok: true, id: "receta-social" });
    expect(mocks.update).not.toHaveBeenCalled();
  });

  it("limpia la miniatura social si no se puede asociar a la receta", async () => {
    mocks.rpc.mockResolvedValue({ data: "receta-social", error: null });
    mocks.downloadCoverImage.mockResolvedValue({
      bytes: new ArrayBuffer(8),
      contentType: "image/jpeg",
      extension: "jpg",
    });
    mocks.eq.mockReturnValue({ eq: mocks.eq, error: { message: "boom" } });

    const result = await saveRecipeDraft({
      ...draft,
      sourceKind: "tiktok",
      sourceUrl: "https://www.tiktok.com/@chef/video/123",
      sourceThumbnailUrl: "https://p16-sign.tiktokcdn.com/foto.jpg",
    });

    expect(result).toEqual({ ok: true, id: "receta-social" });
    expect(mocks.remove).toHaveBeenCalledWith([
      "usuario-1/receta-social.jpg",
    ]);
  });

  it("respeta la elección explícita de no usar portada", async () => {
    mocks.rpc.mockResolvedValue({ data: "receta-social", error: null });

    const result = await saveRecipeDraft(
      {
        ...draft,
        sourceKind: "tiktok",
        sourceUrl: "https://www.tiktok.com/@chef/video/123",
        sourceThumbnailUrl: "https://p16-sign.tiktokcdn.com/foto.jpg",
      },
      { kind: "none" },
    );

    expect(result).toEqual({ ok: true, id: "receta-social" });
    expect(mocks.downloadCoverImage).not.toHaveBeenCalled();
    expect(mocks.upload).not.toHaveBeenCalled();
  });

  it("guarda la narración junto a la receta", async () => {
    mocks.rpc.mockResolvedValue({ data: "receta-narrada", error: null });

    const styled = {
      mode: "bear",
      closing: "¡Servicio!",
      steps: draft.steps.map((step) => ({
        speaker: "sydney",
        instruction: step.instruction,
      })),
    };

    const result = await saveRecipeDraft({ ...draft, styled });

    expect(result).toEqual({ ok: true, id: "receta-narrada" });

    const [, args] = mocks.rpc.mock.calls[0] as [
      string,
      { payload: { styled: unknown } },
    ];

    expect(args.payload.styled).toEqual(styled);
  });

  it("guarda sin narración cuando no existe", async () => {
    mocks.rpc.mockResolvedValue({ data: "receta-sin-narracion", error: null });

    await saveRecipeDraft(draft);

    const [, args] = mocks.rpc.mock.calls[0] as [
      string,
      { payload: { styled: unknown } },
    ];

    expect(args.payload.styled).toBeNull();
  });

  it("rechaza una narración con un cierre demasiado largo", async () => {
    const result = await saveRecipeDraft({
      ...draft,
      styled: {
        mode: "bear",
        closing: "x".repeat(161),
        steps: draft.steps.map((step) => ({
          speaker: "sydney",
          instruction: step.instruction,
        })),
      },
    });

    expect(result).toEqual({ ok: false, error: "invalid_draft" });
    expect(mocks.rpc).not.toHaveBeenCalled();
  });

  it("guarda una lista de consejos vacía cuando el borrador no los trae", async () => {
    mocks.rpc.mockResolvedValue({ data: "receta-sin-tips", error: null });

    await saveRecipeDraft(draft);

    const [, args] = mocks.rpc.mock.calls[0] as [
      string,
      { payload: { tips: string[] } },
    ];

    expect(args.payload.tips).toEqual([]);
  });

  it("transporta los consejos al payload", async () => {
    mocks.rpc.mockResolvedValue({ data: "receta-con-tips", error: null });

    await saveRecipeDraft({
      ...draft,
      tips: ["No amases de más.", "Deja reposar la masa."],
    });

    const [, args] = mocks.rpc.mock.calls[0] as [
      string,
      { payload: { tips: string[] } },
    ];

    expect(args.payload.tips).toEqual([
      "No amases de más.",
      "Deja reposar la masa.",
    ]);
  });

  it("mueve la portada pendiente y marca la pendiente como guardada", async () => {
    mocks.rpc.mockResolvedValue({ data: "receta-pendiente", error: null });
    mocks.maybeSingle.mockResolvedValue({
      data: {
        id: "pendiente-1",
        cover_path: "usuario-1/pending/pendiente-1.jpg",
      },
      error: null,
    });

    const result = await saveRecipeDraft(draft, null, "pendiente-1");

    expect(result).toEqual({ ok: true, id: "receta-pendiente" });
    expect(mocks.move).toHaveBeenCalledWith(
      "usuario-1/pending/pendiente-1.jpg",
      "usuario-1/receta-pendiente.jpg",
    );
    expect(mocks.update).toHaveBeenCalledWith({
      cover_frame: null,
      cover_path: "usuario-1/receta-pendiente.jpg",
      cover_credit: null,
    });
    expect(mocks.update).toHaveBeenCalledWith({
      status: "saved",
      recipe_id: "receta-pendiente",
      cover_path: null,
    });
  });

  it("guarda sin portada si no puede mover la imagen pendiente", async () => {
    mocks.rpc.mockResolvedValue({ data: "receta-sin-portada", error: null });
    mocks.maybeSingle.mockResolvedValue({
      data: {
        id: "pendiente-1",
        cover_path: "usuario-1/pending/pendiente-1.jpg",
      },
      error: null,
    });
    mocks.move.mockResolvedValue({ error: { message: "sin espacio" } });

    const result = await saveRecipeDraft(draft, null, "pendiente-1");

    expect(result).toEqual({
      ok: true,
      id: "receta-sin-portada",
      coverWarning: true,
    });
    expect(mocks.remove).toHaveBeenCalledWith([
      "usuario-1/pending/pendiente-1.jpg",
    ]);
  });

  it("rechaza una pendiente ajena sin crear la receta", async () => {
    mocks.maybeSingle.mockResolvedValue({ data: null, error: null });

    const result = await saveRecipeDraft(draft, null, "pendiente-ajena");

    expect(result).toEqual({ ok: false, error: "save_failed" });
    expect(mocks.rpc).not.toHaveBeenCalled();
  });
});
