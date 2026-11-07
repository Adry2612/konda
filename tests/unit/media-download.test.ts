import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  mkdtemp: vi.fn(),
  readdir: vi.fn(),
  readFile: vi.fn(),
  rm: vi.fn(),
}));

vi.mock("node:fs/promises", () => ({
  mkdtemp: mocks.mkdtemp,
  readdir: mocks.readdir,
  readFile: mocks.readFile,
  rm: mocks.rm,
}));

const { downloadMediaForTranscription } = await import(
  "@/lib/ingestion/media-download"
);

describe("downloadMediaForTranscription", () => {
  beforeEach(() => {
    mocks.mkdtemp.mockReset().mockResolvedValue("/tmp/konda-media-test");
    mocks.readdir.mockReset().mockResolvedValue(["media.m4a"]);
    mocks.readFile.mockReset().mockResolvedValue(Buffer.from([1, 2, 3]));
    mocks.rm.mockReset().mockResolvedValue(undefined);
  });

  it("descarga audio-only y devuelve el tipo correcto", async () => {
    const run = vi.fn().mockResolvedValue("");

    const media = await downloadMediaForTranscription(
      "https://www.instagram.com/reel/abc/",
      run,
    );

    expect(media).toEqual({
      data: expect.any(Uint8Array),
      mimeType: "audio/mp4",
      extension: "m4a",
    });
    expect(run.mock.calls[0][0]).toEqual(
      expect.arrayContaining([
        "-f",
        "bestaudio[ext=m4a]/bestaudio[ext=mp3]/best[acodec!=none][vcodec!=none]/best",
      ]),
    );
    expect(mocks.rm).toHaveBeenCalledWith("/tmp/konda-media-test", {
      recursive: true,
      force: true,
    });
  });

  it("acepta un MP4 muxado", async () => {
    mocks.readdir.mockResolvedValue(["media.mp4"]);

    const media = await downloadMediaForTranscription(
      "https://www.tiktok.com/@cocina/video/123",
      vi.fn().mockResolvedValue(""),
    );

    expect(media.mimeType).toBe("video/mp4");
    expect(media.extension).toBe("mp4");
  });

  it("rechaza un formato no admitido y limpia el temporal", async () => {
    mocks.readdir.mockResolvedValue(["media.exe"]);

    await expect(
      downloadMediaForTranscription(
        "https://www.tiktok.com/@cocina/video/123",
        vi.fn().mockResolvedValue(""),
      ),
    ).rejects.toMatchObject({ code: "media_unavailable" });
    expect(mocks.rm).toHaveBeenCalled();
  });

  it("rechaza un archivo vacío", async () => {
    mocks.readFile.mockResolvedValue(Buffer.alloc(0));

    await expect(
      downloadMediaForTranscription(
        "https://www.tiktok.com/@cocina/video/123",
        vi.fn().mockResolvedValue(""),
      ),
    ).rejects.toMatchObject({ code: "media_unavailable" });
  });

  it("convierte un fallo de descarga en media_unavailable", async () => {
    await expect(
      downloadMediaForTranscription(
        "https://www.instagram.com/reel/abc/",
        vi.fn().mockRejectedValue(new Error("sin red")),
      ),
    ).rejects.toMatchObject({ code: "media_unavailable" });
    expect(mocks.rm).toHaveBeenCalled();
  });
});
