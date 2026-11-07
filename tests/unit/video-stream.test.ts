import { access, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  resetVideoStreamCache,
  resolveStreamSource,
  STREAM_FORMAT,
} from "@/lib/ingestion/video-stream";

const INSTAGRAM = "https://www.instagram.com/reel/Cx3fO5WoWo5/";
const TIKTOK = "https://www.tiktok.com/@cocina/video/123";

let tempRoot: string;

async function fileExists(path: string): Promise<boolean> {
  try {
    await access(path);
    return true;
  } catch {
    return false;
  }
}

function instagramRun(url: string) {
  return vi.fn().mockResolvedValue(
    JSON.stringify({
      url,
      ext: "mp4",
      http_headers: {
        "User-Agent": "KondaTest/1.0",
        "Accept-Encoding": "gzip",
      },
    }),
  );
}

function tikTokRun() {
  return vi.fn(async (args: string[]) => {
    if (args.includes("-j")) {
      return JSON.stringify({
        format_id: "h264_540p_377700-0",
        ext: "mp4",
      });
    }

    const outputIndex = args.indexOf("-o");
    const template = args[outputIndex + 1];
    const path = template.replace("%(ext)s", "mp4");

    await writeFile(path, Buffer.from([1, 2, 3]));

    return "";
  });
}

describe("resolveStreamSource", () => {
  beforeEach(async () => {
    tempRoot = await mkdtemp(join(tmpdir(), "konda-stream-test-"));
  });

  afterEach(async () => {
    await resetVideoStreamCache();
    await rm(tempRoot, { recursive: true, force: true });
  });

  it("resuelve una URL remota de Instagram y filtra cabeceras peligrosas", async () => {
    const run = instagramRun("https://cdn.example.com/video.mp4");

    const source = await resolveStreamSource("instagram", INSTAGRAM, { run });

    expect(source).toEqual({
      kind: "remote",
      url: "https://cdn.example.com/video.mp4",
      headers: { "User-Agent": "KondaTest/1.0" },
      contentType: "video/mp4",
    });
    expect(run.mock.calls[0][0]).toEqual(
      expect.arrayContaining(["-j", "-f", STREAM_FORMAT]),
    );
  });

  it("reutiliza la URL de Instagram durante la caché", async () => {
    const run = instagramRun("https://cdn.example.com/video.mp4");

    await resolveStreamSource("instagram", INSTAGRAM, { run });
    await resolveStreamSource("instagram", INSTAGRAM, { run });

    expect(run).toHaveBeenCalledOnce();
  });

  it("descarga TikTok a un archivo temporal y lo reutiliza", async () => {
    const run = tikTokRun();

    const first = await resolveStreamSource("tiktok", TIKTOK, {
      run,
      tempRoot,
    });
    const second = await resolveStreamSource("tiktok", TIKTOK, {
      run,
      tempRoot,
    });

    expect(first).toMatchObject({
      kind: "file",
      contentType: "video/mp4",
    });
    expect(second).toEqual(first);
    expect(run).toHaveBeenCalledTimes(2);
    expect(first && first.kind === "file" ? await fileExists(first.path) : false).toBe(
      true,
    );
  });

  it("borra el archivo temporal al caducar la caché", async () => {
    const run = tikTokRun();
    const rmSpy = vi.fn(rm);
    let now = 1_000;

    const first = await resolveStreamSource("tiktok", TIKTOK, {
      run,
      tempRoot,
      rm: rmSpy,
      now: () => now,
    });

    expect(first && first.kind === "file" ? await fileExists(first.path) : false).toBe(
      true,
    );

    now += 10 * 60 * 1000 + 1;

    await resolveStreamSource("tiktok", TIKTOK, {
      run,
      tempRoot,
      rm: rmSpy,
      now: () => now,
    });

    expect(rmSpy).toHaveBeenCalledWith(
      expect.stringContaining("konda-stream-"),
      { recursive: true, force: true },
    );
    expect(
      first && first.kind === "file" ? await fileExists(first.path) : false,
    ).toBe(false);
  });

  it("devuelve null si yt-dlp no devuelve metadatos válidos", async () => {
    const run = vi.fn().mockResolvedValue("no-json");

    await expect(
      resolveStreamSource("instagram", INSTAGRAM, { run }),
    ).resolves.toBeNull();
  });

  it("rechaza una URL directa que no sea https", async () => {
    const run = instagramRun("http://cdn.example.com/video.mp4");

    await expect(
      resolveStreamSource("instagram", INSTAGRAM, { run }),
    ).resolves.toBeNull();
  });

  it("devuelve null y limpia si TikTok no produce archivo", async () => {
    const run = vi.fn(async (args: string[]) => {
      if (args.includes("-j")) {
        return JSON.stringify({ format_id: "h264", ext: "mp4" });
      }

      return "";
    });

    await expect(
      resolveStreamSource("tiktok", TIKTOK, { run, tempRoot }),
    ).resolves.toBeNull();
  });
});
