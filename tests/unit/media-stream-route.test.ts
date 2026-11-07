import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  getCurrentUser: vi.fn(),
  resolveStreamSource: vi.fn(),
}));

vi.mock("@/lib/auth", () => ({ getCurrentUser: mocks.getCurrentUser }));
vi.mock("@/lib/ingestion/video-stream", () => ({
  resolveStreamSource: mocks.resolveStreamSource,
}));

const { GET } = await import("@/app/api/media/stream/route");

const INSTAGRAM = "https://www.instagram.com/reel/Cx3fO5WoWo5/";
const TIKTOK = "https://www.tiktok.com/@cocina/video/123";

let tempRoot: string;

function request(url: string, range?: string): NextRequest {
  return new NextRequest(
    `http://localhost/api/media/stream?url=${encodeURIComponent(url)}`,
    { headers: range ? { range } : undefined },
  );
}

describe("GET /api/media/stream", () => {
  beforeEach(async () => {
    tempRoot = await mkdtemp(join(tmpdir(), "konda-stream-route-"));
    mocks.getCurrentUser.mockReset().mockResolvedValue({ id: "usuario-1" });
    mocks.resolveStreamSource.mockReset();
  });

  afterEach(async () => {
    vi.unstubAllGlobals();
    await rm(tempRoot, { recursive: true, force: true });
  });

  it("exige sesión", async () => {
    mocks.getCurrentUser.mockResolvedValue(null);

    const response = await GET(request(INSTAGRAM));

    expect(response.status).toBe(401);
    expect(mocks.resolveStreamSource).not.toHaveBeenCalled();
  });

  it("rechaza fuentes que no son sociales", async () => {
    const response = await GET(
      request("https://www.youtube.com/watch?v=dQw4w9WgXcQ"),
    );

    expect(response.status).toBe(400);
    expect(mocks.resolveStreamSource).not.toHaveBeenCalled();
  });

  it("responde 502 si el vídeo no se puede resolver", async () => {
    mocks.resolveStreamSource.mockResolvedValue(null);

    const response = await GET(request(INSTAGRAM));

    expect(response.status).toBe(502);
  });

  it("reenvía el rango al CDN de Instagram", async () => {
    mocks.resolveStreamSource.mockResolvedValue({
      kind: "remote",
      url: "https://cdn.example.com/video.mp4",
      headers: { "User-Agent": "KondaTest/1.0" },
      contentType: "video/mp4",
    });
    const fetchMock = vi.fn().mockResolvedValue(
      new Response("abcdef", {
        status: 206,
        headers: {
          "accept-ranges": "bytes",
          "content-length": "6",
          "content-range": "bytes 0-5/10",
          "content-type": "video/mp4",
        },
      }),
    );
    vi.stubGlobal("fetch", fetchMock);

    const response = await GET(request(INSTAGRAM, "bytes=0-5"));

    expect(response.status).toBe(206);
    expect(response.headers.get("content-range")).toBe("bytes 0-5/10");
    expect(await response.text()).toBe("abcdef");
    expect(fetchMock).toHaveBeenCalledWith(
      "https://cdn.example.com/video.mp4",
      expect.objectContaining({
        headers: {
          "User-Agent": "KondaTest/1.0",
          Range: "bytes=0-5",
        },
      }),
    );
  });

  it("sirve un archivo temporal de TikTok con 206 y Content-Range", async () => {
    const path = join(tempRoot, "media.mp4");
    await writeFile(path, "0123456789");
    mocks.resolveStreamSource.mockResolvedValue({
      kind: "file",
      path,
      contentType: "video/mp4",
    });

    const response = await GET(request(TIKTOK, "bytes=2-5"));

    expect(response.status).toBe(206);
    expect(response.headers.get("content-range")).toBe("bytes 2-5/10");
    expect(response.headers.get("content-length")).toBe("4");
    expect(response.headers.get("accept-ranges")).toBe("bytes");
    expect(await response.text()).toBe("2345");
  });

  it("sirve el archivo completo sin Range", async () => {
    const path = join(tempRoot, "media.mp4");
    await writeFile(path, "0123456789");
    mocks.resolveStreamSource.mockResolvedValue({
      kind: "file",
      path,
      contentType: "video/mp4",
    });

    const response = await GET(request(TIKTOK));

    expect(response.status).toBe(200);
    expect(response.headers.get("content-length")).toBe("10");
    expect(await response.text()).toBe("0123456789");
  });

  it("responde 416 si el rango no es válido", async () => {
    const path = join(tempRoot, "media.mp4");
    await writeFile(path, "0123456789");
    mocks.resolveStreamSource.mockResolvedValue({
      kind: "file",
      path,
      contentType: "video/mp4",
    });

    const response = await GET(request(TIKTOK, "bytes=20-30"));

    expect(response.status).toBe(416);
    expect(response.headers.get("content-range")).toBe("bytes */10");
  });
});
