import { describe, expect, it, vi } from "vitest";
import { MAX_MARKDOWN_IMAGE_BYTES } from "@/lib/markdown/images";
import { resolveMarkdownImage } from "@/lib/markdown/images";

function imageResponse(contentType: string, bytes: Uint8Array) {
  return {
    ok: true,
    headers: {
      get: (name: string) =>
        name.toLowerCase() === "content-type" ? contentType : null,
    },
    arrayBuffer: async () => bytes.buffer,
  } as unknown as Response;
}

describe("imágenes de markdown", () => {
  it("acepta una data URI PNG", async () => {
    const bytes = Buffer.from("png-pequeño");
    const result = await resolveMarkdownImage(
      `data:image/png;base64,${bytes.toString("base64")}`,
    );

    expect(result).toEqual({
      bytes: expect.any(ArrayBuffer),
      contentType: "image/png",
      extension: "png",
    });
  });

  it("acepta una URL https pública", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValue(
        imageResponse("image/jpeg", new Uint8Array([1, 2, 3])),
      );
    vi.stubGlobal("fetch", fetchMock);

    const result = await resolveMarkdownImage(
      "https://ejemplo.com/portada.jpg",
      fetchMock as unknown as typeof fetch,
    );

    expect(result?.contentType).toBe("image/jpeg");
    expect(fetchMock).toHaveBeenCalled();
    vi.unstubAllGlobals();
  });

  it.each([
    "https://localhost/portada.jpg",
    "https://192.168.1.10/portada.jpg",
  ])("rechaza una URL no pública: %s", async (url) => {
    const fetchMock = vi.fn();
    const result = await resolveMarkdownImage(
      url,
      fetchMock as unknown as typeof fetch,
    );

    expect(result).toBeNull();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("acepta una URL http pública de un markdown antiguo", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValue(
        imageResponse("image/jpeg", new Uint8Array([1, 2, 3])),
      );

    const result = await resolveMarkdownImage(
      "http://ejemplo.com/portada.jpg",
      fetchMock as unknown as typeof fetch,
    );

    expect(result?.contentType).toBe("image/jpeg");
    expect(fetchMock).toHaveBeenCalled();
  });

  it("reconoce una WebP aunque el host declare octet-stream", async () => {
    const webp = new Uint8Array([
      0x52, 0x49, 0x46, 0x46, 0, 0, 0, 0, 0x57, 0x45, 0x42, 0x50,
    ]);
    const fetchMock = vi
      .fn()
      .mockResolvedValue(
        imageResponse("application/octet-stream", webp),
      );

    const result = await resolveMarkdownImage(
      "https://ejemplo.com/portada.webp",
      fetchMock as unknown as typeof fetch,
    );

    expect(result).toMatchObject({
      contentType: "image/webp",
      extension: "webp",
    });
  });

  it("rechaza un tipo de imagen no admitido", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValue(
        imageResponse("image/svg+xml", new Uint8Array([1, 2, 3])),
      );

    const result = await resolveMarkdownImage(
      "https://ejemplo.com/portada.svg",
      fetchMock as unknown as typeof fetch,
    );

    expect(result).toBeNull();
  });

  it.each([
    "data:image/svg+xml;base64,PHN2Zz4=",
    "data:image/png;base64,@@@",
  ])("rechaza una data URI no admitida: %s", async (value) => {
    expect(await resolveMarkdownImage(value)).toBeNull();
  });

  it.each([
    ["data:image/webp;base64,UklGRg==", "image/webp", "webp"],
    ["data:image/avif;base64,AAAA", "image/avif", "avif"],
    ["data:image/gif;base64,R0lG", "image/gif", "gif"],
  ])("acepta la data URI %s", async (value, contentType, extension) => {
    expect(await resolveMarkdownImage(value)).toMatchObject({
      contentType,
      extension,
    });
  });

  it("rechaza una imagen embebida demasiado grande", async () => {
    const bytes = Buffer.alloc(MAX_MARKDOWN_IMAGE_BYTES + 1);

    expect(
      await resolveMarkdownImage(
        `data:image/png;base64,${bytes.toString("base64")}`,
      ),
    ).toBeNull();
  });
});
