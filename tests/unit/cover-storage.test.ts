import { describe, expect, it, vi } from "vitest";
import {
  downloadCoverImage,
  MAX_COVER_BYTES,
  publicHttpsUrl,
} from "@/lib/media/cover-storage";
import { coverPublicUrl } from "@/lib/media/cover";

function imageResponse(
  bytes: Uint8Array,
  headers: Record<string, string> = {},
) {
  return new Response(bytes.buffer as ArrayBuffer, {
    status: 200,
    headers: {
      "content-type": "image/jpeg",
      ...headers,
    },
  });
}

describe("publicHttpsUrl", () => {
  it.each([
    "https://images.example.com/plato.jpg",
    "https://upload.wikimedia.org/plato.png",
  ])("acepta %s", (value) => {
    expect(publicHttpsUrl(value)?.toString()).toBe(value);
  });

  it.each([
    "http://images.example.com/plato.jpg",
    "https://localhost/plato.jpg",
    "https://127.0.0.1/plato.jpg",
    "https://192.168.1.10/plato.jpg",
    "https://169.254.169.254/latest/meta-data",
    "https://[::1]/plato.jpg",
    "https://usuario:clave@images.example.com/plato.jpg",
  ])("rechaza %s", (value) => {
    expect(publicHttpsUrl(value)).toBeNull();
  });
});

describe("coverPublicUrl", () => {
  it("normaliza una base con barra final y una ruta con barra inicial", () => {
    expect(
      coverPublicUrl(
        "https://zdokwvztrgxmjprsvtcv.supabase.co/",
        "/usuario-1/receta-1.jpg",
      ),
    ).toBe(
      "https://zdokwvztrgxmjprsvtcv.supabase.co/storage/v1/object/public/recipe-covers/usuario-1/receta-1.jpg",
    );
  });

  it("devuelve null sin base o sin ruta", () => {
    expect(coverPublicUrl(undefined, "usuario-1/receta.jpg")).toBeNull();
    expect(coverPublicUrl("https://example.com", null)).toBeNull();
    expect(coverPublicUrl("https://example.com", "  ")).toBeNull();
  });
});

describe("downloadCoverImage", () => {
  it("descarga un JPEG dentro del límite", async () => {
    const fetchImpl = vi.fn().mockResolvedValue(imageResponse(new Uint8Array(4)));

    const file = await downloadCoverImage(
      "https://images.example.com/plato.jpg",
      fetchImpl,
    );

    expect(file).toEqual({
      bytes: expect.any(ArrayBuffer),
      contentType: "image/jpeg",
      extension: "jpg",
    });
  });

  it("rechaza una imagen declarada demasiado grande", async () => {
    const fetchImpl = vi.fn().mockResolvedValue(
      imageResponse(new Uint8Array(4), {
        "content-length": String(MAX_COVER_BYTES + 1),
      }),
    );

    expect(
      await downloadCoverImage(
        "https://images.example.com/plato.jpg",
        fetchImpl,
      ),
    ).toBeNull();
  });

  it("rechaza una imagen que supera el límite al leerla", async () => {
    const fetchImpl = vi
      .fn()
      .mockResolvedValue(
        imageResponse(new Uint8Array(MAX_COVER_BYTES + 1)),
      );

    expect(
      await downloadCoverImage(
        "https://images.example.com/plato.jpg",
        fetchImpl,
      ),
    ).toBeNull();
  });

  it("rechaza un tipo que no es JPEG ni PNG", async () => {
    const fetchImpl = vi.fn().mockResolvedValue(
      imageResponse(new Uint8Array(4), {
        "content-type": "text/html",
      }),
    );

    expect(
      await downloadCoverImage(
        "https://images.example.com/plato.jpg",
        fetchImpl,
      ),
    ).toBeNull();
  });

  it("no descarga desde un host privado", async () => {
    const fetchImpl = vi.fn();

    expect(
      await downloadCoverImage(
        "https://127.0.0.1/plato.jpg",
        fetchImpl,
      ),
    ).toBeNull();
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it("rechaza una redirección a un host privado", async () => {
    const fetchImpl = vi.fn().mockResolvedValue(
      new Response(null, {
        status: 302,
        headers: { location: "https://10.0.0.5/plato.jpg" },
      }),
    );

    expect(
      await downloadCoverImage(
        "https://images.example.com/plato.jpg",
        fetchImpl,
      ),
    ).toBeNull();
  });

  it("sigue una redirección pública", async () => {
    const fetchImpl = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(null, {
          status: 302,
          headers: { location: "https://cdn.example.com/plato.jpg" },
        }),
      )
      .mockResolvedValueOnce(imageResponse(new Uint8Array(4)));

    const file = await downloadCoverImage(
      "https://images.example.com/plato.jpg",
      fetchImpl,
    );

    expect(file?.contentType).toBe("image/jpeg");
    expect(fetchImpl).toHaveBeenCalledTimes(2);
  });

  it("devuelve null si la petición falla", async () => {
    const fetchImpl = vi.fn().mockRejectedValue(new Error("sin red"));

    expect(
      await downloadCoverImage(
        "https://images.example.com/plato.jpg",
        fetchImpl,
      ),
    ).toBeNull();
  });
});
