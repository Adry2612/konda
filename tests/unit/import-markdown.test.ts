import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => {
  const eq = vi.fn();
  eq.mockReturnValue({ eq, maybeSingle: vi.fn() });

  return {
    getUser: vi.fn(),
    from: vi.fn(),
    select: vi.fn(),
    insert: vi.fn(),
    update: vi.fn(),
    eq,
    maybeSingle: vi.fn(),
    revalidatePath: vi.fn(),
    resolveMarkdownImage: vi.fn(),
    storePendingCover: vi.fn(),
    storeCoverFile: vi.fn(),
    removePendingCover: vi.fn(),
  };
});

vi.mock("@/lib/auth", () => ({ getCurrentUser: mocks.getUser }));
vi.mock("@/lib/supabase/server", () => ({
  createClient: async () => ({ from: mocks.from }),
}));
vi.mock("next/cache", () => ({ revalidatePath: mocks.revalidatePath }));
vi.mock("@/lib/markdown/images", () => ({
  resolveMarkdownImage: mocks.resolveMarkdownImage,
}));
vi.mock("@/lib/media/pending-cover", () => ({
  storePendingCover: mocks.storePendingCover,
  removePendingCover: mocks.removePendingCover,
}));
vi.mock("@/lib/media/cover-save", () => ({
  COVER_BUCKET: "recipe-covers",
  storeCoverFile: mocks.storeCoverFile,
}));

const { importMarkdownFile } = await import(
  "@/app/(app)/recipes/new/import-actions"
);

const markdown = [
  "# Tortilla",
  "Ingredientes y pasos.",
  "# Croquetas",
  "Ingredientes y pasos.",
].join("\n");

describe("importMarkdownFile", () => {
  beforeEach(() => {
    mocks.getUser.mockReset().mockResolvedValue({ id: "usuario-1" });
    mocks.from.mockReset().mockReturnValue({
      select: mocks.select,
      insert: mocks.insert,
      update: mocks.update,
    });
    mocks.select.mockReset().mockReturnValue({ eq: mocks.eq });
    mocks.eq.mockReset();
    mocks.eq.mockReturnValue({ eq: mocks.eq, maybeSingle: mocks.maybeSingle });
    mocks.maybeSingle.mockReset().mockResolvedValue({ data: null, error: null });
    mocks.insert.mockReset().mockResolvedValue({ error: null });

    const updateChain = {
      eq: vi.fn(),
      then: (resolve: (value: { error: null }) => unknown) =>
        resolve({ error: null }),
    };
    updateChain.eq.mockReturnValue(updateChain);
    mocks.update.mockReset().mockReturnValue(updateChain);
    mocks.revalidatePath.mockReset();
    mocks.resolveMarkdownImage.mockReset();
    mocks.storePendingCover.mockReset().mockResolvedValue("usuario-1/pending/x.jpg");
    mocks.storeCoverFile.mockReset().mockResolvedValue("usuario-1/r1.webp");
    mocks.removePendingCover.mockReset().mockResolvedValue(undefined);
  });

  it("importa varias recetas y devuelve el recuento", async () => {
    const result = await importMarkdownFile({
      fileName: "recetas.md",
      text: markdown,
    });

    expect(result).toMatchObject({
      ok: true,
      imported: 2,
      skipped: 0,
      imagesSkipped: 0,
      truncated: false,
    });
    expect(result.ok && result.items).toHaveLength(2);
    expect(result.ok && result.items.map((item) => item.title)).toEqual([
      "Tortilla",
      "Croquetas",
    ]);
    expect(mocks.insert).toHaveBeenCalledTimes(2);
  });

  it("reutiliza una receta que ya está pendiente y la devuelve", async () => {
    mocks.maybeSingle
      .mockResolvedValueOnce({
        data: {
          id: "pendiente-1",
          title_guess: "Tortilla",
          cover_path: null,
          status: "pending",
        },
        error: null,
      })
      .mockResolvedValueOnce({ data: null, error: null });

    const result = await importMarkdownFile({
      fileName: "recetas.md",
      text: markdown,
    });

    expect(result).toMatchObject({ ok: true, imported: 1, skipped: 1 });
    expect(result.ok && result.items).toEqual([
      expect.objectContaining({ id: "pendiente-1", title: "Tortilla" }),
      expect.objectContaining({ title: "Croquetas" }),
    ]);
  });

  it("devuelve a la cola una copia descartada", async () => {
    mocks.maybeSingle
      .mockResolvedValueOnce({
        data: {
          id: "descartada-1",
          title_guess: "Tortilla",
          cover_path: null,
          status: "discarded",
        },
        error: null,
      })
      .mockResolvedValueOnce({ data: null, error: null });

    const result = await importMarkdownFile({
      fileName: "recetas.md",
      text: markdown,
    });

    expect(result).toMatchObject({ ok: true, imported: 2, skipped: 0 });
    expect(result.ok && result.items).toEqual([
      expect.objectContaining({ id: "descartada-1", title: "Tortilla" }),
      expect.objectContaining({ title: "Croquetas" }),
    ]);
    expect(mocks.update).toHaveBeenCalledWith(
      expect.objectContaining({ status: "pending", recipe_id: null }),
    );
  });

  it("repara la portada de una receta guardada sin imagen", async () => {
    mocks.maybeSingle
      .mockResolvedValueOnce({
        data: {
          id: "guardada-1",
          title_guess: "Tortilla",
          cover_path: null,
          status: "saved",
          recipe_id: "r1",
        },
        error: null,
      })
      .mockResolvedValueOnce({
        data: { id: "r1", cover_path: null },
        error: null,
      });
    mocks.resolveMarkdownImage.mockResolvedValue({
      bytes: new ArrayBuffer(4),
      contentType: "image/webp",
      extension: "webp",
    });

    const result = await importMarkdownFile({
      fileName: "recetas.md",
      text: [
        "---",
        "title: Tortilla",
        "cover: https://ejemplo.com/tortilla.webp",
        "---",
        "Ingredientes.",
      ].join("\n"),
    });

    expect(result).toMatchObject({
      ok: true,
      imported: 0,
      skipped: 1,
      coversRecovered: 1,
    });
    expect(result.ok && result.items).toHaveLength(0);
    expect(mocks.storeCoverFile).toHaveBeenCalledWith(
      expect.anything(),
      "usuario-1",
      "r1",
      expect.objectContaining({ contentType: "image/webp" }),
    );
    expect(mocks.update).toHaveBeenCalledWith(
      expect.objectContaining({ cover_path: "usuario-1/r1.webp" }),
    );
  });

  it("no vuelve a descargar la portada de una receta guardada que ya la tiene", async () => {
    mocks.maybeSingle
      .mockResolvedValueOnce({
        data: {
          id: "guardada-1",
          title_guess: "Tortilla",
          cover_path: null,
          status: "saved",
          recipe_id: "r1",
        },
        error: null,
      })
      .mockResolvedValueOnce({
        data: { id: "r1", cover_path: "usuario-1/r1.jpg" },
        error: null,
      });

    const result = await importMarkdownFile({
      fileName: "recetas.md",
      text: [
        "---",
        "title: Tortilla",
        "cover: https://ejemplo.com/tortilla.webp",
        "---",
        "Ingredientes.",
      ].join("\n"),
    });

    expect(result).toMatchObject({ ok: true, imported: 0, skipped: 1 });
    expect(mocks.resolveMarkdownImage).not.toHaveBeenCalled();
    expect(mocks.storeCoverFile).not.toHaveBeenCalled();
  });

  it("recupera la portada al reimportar una pendiente sin imagen", async () => {
    mocks.maybeSingle
      .mockResolvedValueOnce({
        data: {
          id: "pendiente-1",
          title_guess: "Tortilla",
          cover_path: null,
          status: "pending",
        },
        error: null,
      })
      .mockResolvedValueOnce({ data: null, error: null });
    mocks.resolveMarkdownImage.mockResolvedValue({
      bytes: new ArrayBuffer(4),
      contentType: "image/webp",
      extension: "webp",
    });

    const result = await importMarkdownFile({
      fileName: "recetas.md",
      text: [
        "---",
        "title: Tortilla",
        "cover: https://ejemplo.com/tortilla.webp",
        "---",
        "Ingredientes.",
      ].join("\n"),
    });

    expect(result).toMatchObject({ ok: true, imported: 0, skipped: 1 });
    expect(mocks.update).toHaveBeenCalledWith({
      cover_path: "usuario-1/pending/x.jpg",
    });
    expect(mocks.storePendingCover).toHaveBeenCalledWith(
      expect.anything(),
      "usuario-1",
      "pendiente-1",
      expect.objectContaining({ contentType: "image/webp" }),
    );
  });

  it("resuelve una imagen relativa con la URL de origen del bloque", async () => {
    mocks.resolveMarkdownImage.mockResolvedValue({
      bytes: new ArrayBuffer(4),
      contentType: "image/webp",
      extension: "webp",
    });

    await importMarkdownFile({
      fileName: "recetas.md",
      text: [
        "---",
        "title: Tortilla",
        "source: https://ejemplo.com/recetas/tortilla",
        "cover: ./portada.webp",
        "---",
        "Ingredientes.",
      ].join("\n"),
    });

    expect(mocks.resolveMarkdownImage).toHaveBeenCalledWith(
      "https://ejemplo.com/recetas/portada.webp",
    );
  });

  it("guarda la portada declarada en el frontmatter", async () => {
    mocks.resolveMarkdownImage.mockResolvedValue({
      bytes: new ArrayBuffer(4),
      contentType: "image/jpeg",
      extension: "jpg",
    });

    const result = await importMarkdownFile({
      fileName: "recetas.md",
      text: [
        "---",
        "title: Tortilla",
        "cover: https://ejemplo.com/tortilla.jpg",
        "---",
        "Ingredientes.",
      ].join("\n"),
    });

    expect(result).toMatchObject({ ok: true, imported: 1 });
    expect(mocks.storePendingCover).toHaveBeenCalled();
    expect(mocks.insert).toHaveBeenCalledWith(
      expect.objectContaining({
        cover_path: "usuario-1/pending/x.jpg",
      }),
    );
  });

  it("cuenta las imágenes que no se pueden usar sin bloquear la receta", async () => {
    mocks.resolveMarkdownImage.mockResolvedValue(null);

    const result = await importMarkdownFile({
      fileName: "recetas.md",
      text: [
        "---",
        "title: Tortilla",
        "cover: https://ejemplo.com/portada.svg",
        "---",
        "Ingredientes.",
      ].join("\n"),
    });

    expect(result).toMatchObject({
      ok: true,
      imported: 1,
      imagesSkipped: 1,
    });
    expect(mocks.insert).toHaveBeenCalledWith(
      expect.objectContaining({ cover_path: null }),
    );
  });

  it("sigue con las demás recetas si una inserción falla", async () => {
    mocks.insert
      .mockResolvedValueOnce({ error: { code: "23505" } })
      .mockResolvedValueOnce({ error: null });

    const result = await importMarkdownFile({
      fileName: "recetas.md",
      text: markdown,
    });

    expect(result).toMatchObject({ ok: true, imported: 1, skipped: 1 });
  });

  it("rechaza extensiones no admitidas", async () => {
    expect(
      await importMarkdownFile({ fileName: "recetas.txt", text: markdown }),
    ).toEqual({ ok: false, error: "invalid_file" });
  });

  it("rechaza un archivo vacío", async () => {
    expect(
      await importMarkdownFile({ fileName: "recetas.md", text: "   " }),
    ).toEqual({ ok: false, error: "empty" });
  });

  it("rechaza un archivo demasiado grande antes de procesarlo", async () => {
    expect(
      await importMarkdownFile({
        fileName: "recetas.md",
        text: "x".repeat(2 * 1024 * 1024 + 1),
      }),
    ).toEqual({ ok: false, error: "too_large" });
  });

  it("rechaza un archivo sin recetas reconocibles", async () => {
    expect(
      await importMarkdownFile({ fileName: "recetas.md", text: "\n\n" }),
    ).toEqual({ ok: false, error: "empty" });
  });

  it("rechaza la importación sin sesión", async () => {
    mocks.getUser.mockResolvedValue(null);

    expect(
      await importMarkdownFile({ fileName: "recetas.md", text: markdown }),
    ).toEqual({ ok: false, error: "unauthorized" });
  });
});
