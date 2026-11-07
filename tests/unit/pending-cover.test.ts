import type { SupabaseClient } from "@supabase/supabase-js";
import { describe, expect, it, vi } from "vitest";
import {
  movePendingCover,
  pendingCoverPath,
  removePendingCover,
  storePendingCover,
} from "@/lib/media/pending-cover";

function client(error: unknown = null) {
  const storage = {
    upload: vi.fn().mockResolvedValue({ error }),
    move: vi.fn().mockResolvedValue({ error }),
    download: vi.fn().mockResolvedValue({ data: null, error: null }),
    remove: vi.fn().mockResolvedValue({ error }),
  };

  return {
    storage,
    supabase: {
      storage: { from: () => storage },
    } as unknown as SupabaseClient,
  };
}

describe("portada de una receta pendiente", () => {
  it("construye la ruta dentro de la carpeta del usuario", () => {
    expect(pendingCoverPath("usuario-1", "p1", "jpg")).toBe(
      "usuario-1/pending/p1.jpg",
    );
  });

  it("guarda la imagen con su tipo y sobrescribe la anterior", async () => {
    const { supabase, storage } = client();

    const path = await storePendingCover(supabase, "usuario-1", "p1", {
      bytes: new ArrayBuffer(4),
      contentType: "image/jpeg",
      extension: "jpg",
    });

    expect(path).toBe("usuario-1/pending/p1.jpg");
    expect(storage.upload).toHaveBeenCalledWith(
      "usuario-1/pending/p1.jpg",
      expect.any(ArrayBuffer),
      { contentType: "image/jpeg", upsert: true },
    );
  });

  it("devuelve null si el almacenamiento rechaza la imagen", async () => {
    const { supabase } = client({ message: "sin espacio" });

    expect(
      await storePendingCover(supabase, "usuario-1", "p1", {
        bytes: new ArrayBuffer(4),
        contentType: "image/png",
        extension: "png",
      }),
    ).toBeNull();
  });

  it("mueve la portada a la ruta de la receta", async () => {
    const { supabase } = client();

    expect(
      await movePendingCover(
        supabase,
        "usuario-1",
        "usuario-1/pending/p1.jpg",
        "r1",
      ),
    ).toBe("usuario-1/r1.jpg");
  });

  it("copia la portada si el almacenamiento no la puede mover", async () => {
    const { supabase, storage } = client();
    storage.move.mockResolvedValue({ error: { message: "no move" } });
    storage.download.mockResolvedValue({
      data: new Blob([new Uint8Array([1, 2, 3])], { type: "image/webp" }),
      error: null,
    });

    expect(
      await movePendingCover(
        supabase,
        "usuario-1",
        "usuario-1/pending/p1.webp",
        "r1",
      ),
    ).toBe("usuario-1/r1.webp");
    expect(storage.upload).toHaveBeenCalledWith(
      "usuario-1/r1.webp",
      expect.any(ArrayBuffer),
      { contentType: "image/webp", upsert: true },
    );
    expect(storage.remove).toHaveBeenCalledWith([
      "usuario-1/pending/p1.webp",
    ]);
  });

  it("elimina la portada pendiente al descartar", async () => {
    const { supabase, storage } = client();

    await removePendingCover(supabase, "usuario-1/pending/p1.jpg");

    expect(storage.remove).toHaveBeenCalledWith([
      "usuario-1/pending/p1.jpg",
    ]);
  });
});
