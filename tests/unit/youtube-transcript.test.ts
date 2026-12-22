import { writeFile } from "node:fs/promises";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  childProcessEnv,
  clearYouTubeTranscriptCache,
  fetchYouTubeTranscript,
  parseVtt,
  parseVttSegments,
  pickCaptionCandidates,
  YouTubeTranscriptError,
  type TranscriptDeps,
} from "@/lib/ingestion/youtube-transcript";

const vtt = `WEBVTT
Kind: captions
Language: es

00:00:01.000 --> 00:00:03.000
Conocemos <c>bien</c> el amor

00:00:03.000 --> 00:00:05.000
Conocemos bien el amor

00:00:05.000 --> 00:00:08.000
Tú conoces las reglas,
igual que yo
`;

/**
 * Metadatos reales del vídeo https://www.youtube.com/shorts/00RriFTC-no,
 * recortados. YouTube declara `ar` pero la pista útil es `es-orig`.
 */
const realFixture = {
  language: "ar",
  description: "",
  subtitles: {},
  automatic_captions: {
    ar: {},
    "ar-orig": {},
    es: {},
    "es-orig": {},
    en: {},
  },
};

function metadataError(message: string): Error & { stderr: string } {
  return Object.assign(new Error(message), { stderr: message });
}

describe("childProcessEnv", () => {
  it("no hereda los cargadores de librerías que inyecta el editor", () => {
    process.env.DYLD_INSERT_LIBRARIES = "/ruta/extension.dylib";

    const env = childProcessEnv();

    expect(env.DYLD_INSERT_LIBRARIES).toBeUndefined();
    expect(env.PATH).toContain("/opt/homebrew/bin");
    delete process.env.DYLD_INSERT_LIBRARIES;
  });
});

describe("parseVtt", () => {
  it("quita cabeceras, tiempos, etiquetas y líneas repetidas", () => {
    expect(parseVtt(vtt)).toBe(
      "Conocemos bien el amor Tú conoces las reglas, igual que yo",
    );
  });

  it("devuelve cadena vacía si no hay texto", () => {
    expect(parseVtt("WEBVTT\n\n00:00:01.000 --> 00:00:02.000\n")).toBe("");
  });
});

describe("parseVttSegments", () => {
  it("conserva el segundo de inicio y deduplica repeticiones consecutivas", () => {
    expect(parseVttSegments(vtt)).toEqual([
      { start: 1, text: "Conocemos bien el amor" },
      { start: 5, text: "Tú conoces las reglas, igual que yo" },
    ]);
  });

  it("acepta marcas de tiempo con horas", () => {
    expect(
      parseVttSegments(
        "WEBVTT\n\n01:02:03.500 --> 01:02:05.000\nPaso tardío\n",
      ),
    ).toEqual([{ start: 3723.5, text: "Paso tardío" }]);
  });
});

describe("pickCaptionCandidates", () => {
  it("prefiere la pista original aunque el idioma declarado sea otro", () => {
    expect(pickCaptionCandidates(realFixture)[0]).toEqual({
      language: "es-orig",
      source: "automatic",
    });
  });

  it("ordena las pistas originales antes que las traducciones", () => {
    const languages = pickCaptionCandidates(realFixture).map(
      (candidate) => candidate.language,
    );

    expect(languages.indexOf("es-orig")).toBeLessThan(
      languages.indexOf("es"),
    );
    expect(languages.indexOf("ar")).toBeGreaterThan(languages.indexOf("es"));
  });

  it("prefiere español sobre inglés cuando no hay original", () => {
    expect(
      pickCaptionCandidates({
        language: "ja",
        subtitles: { en: {}, es: {} },
      })[0],
    ).toEqual({ language: "es", source: "manual" });
  });

  it("deduplica conservando la pista manual", () => {
    const candidates = pickCaptionCandidates({
      language: "ja",
      subtitles: { es: {} },
      automatic_captions: { es: {}, en: {} },
    });

    expect(candidates.filter((candidate) => candidate.language === "es")).toEqual([
      { language: "es", source: "manual" },
    ]);
  });

  it("devuelve una lista vacía si no hay ninguna pista", () => {
    expect(pickCaptionCandidates({})).toEqual([]);
  });
});

describe("fetchYouTubeTranscript", () => {
  beforeEach(() => {
    clearYouTubeTranscriptCache();
  });

  it("reintenta la siguiente pista cuando la primera da 429", async () => {
    let downloads = 0;
    const run = vi.fn(async (args: string[]) => {
      if (args.includes("--dump-json")) {
        return JSON.stringify({
          language: "ja",
          subtitles: { es: {}, fr: {} },
        });
      }

      downloads += 1;

      if (downloads === 1) {
        throw metadataError("ERROR: HTTP Error 429: Too Many Requests");
      }

      const template = args[args.indexOf("-o") + 1];
      await writeFile(
        template.replace("%(id)s", "video").replace("%(ext)s", "vtt"),
        vtt,
      );

      return "";
    });

    const transcript = await fetchYouTubeTranscript(
      "https://youtu.be/reintento",
      { run },
    );

    expect(transcript).toEqual({
      text: parseVtt(vtt),
      language: "fr",
      source: "manual",
      segments: parseVttSegments(vtt),
    });
    expect(downloads).toBe(2);
  });

  it("no intenta más de tres pistas", async () => {
    let downloads = 0;
    const run = vi.fn(async (args: string[]) => {
      if (args.includes("--dump-json")) {
        return JSON.stringify({
          language: "ja",
          subtitles: { ja: {}, es: {}, en: {}, fr: {}, de: {} },
        });
      }

      downloads += 1;
      throw metadataError("ERROR: HTTP Error 429: Too Many Requests");
    });

    await expect(
      fetchYouTubeTranscript("https://youtu.be/limite", { run }),
    ).rejects.toMatchObject({ code: "rate_limited" });
    expect(downloads).toBe(3);
  });

  it("se detiene si la herramienta no está instalada", async () => {
    let downloads = 0;
    const run = vi.fn(async (args: string[]) => {
      if (args.includes("--dump-json")) {
        return JSON.stringify(realFixture);
      }

      downloads += 1;
      throw Object.assign(new Error("spawn yt-dlp ENOENT"), {
        code: "ENOENT",
      });
    });

    await expect(
      fetchYouTubeTranscript("https://youtu.be/sin-herramienta", { run }),
    ).rejects.toMatchObject({ code: "tool_missing" });
    expect(downloads).toBe(1);
  });

  it("usa la descripción cuando no hay pistas", async () => {
    const run: TranscriptDeps["run"] = vi.fn(async (args: string[]) =>
      args.includes("--dump-json")
        ? JSON.stringify({
            language: "es",
            description: "Ingredientes: tomate, cebolla y aceite de oliva.",
            subtitles: {},
            automatic_captions: {},
          })
        : "",
    );

    const transcript = await fetchYouTubeTranscript(
      "https://youtu.be/sin-pistas",
      { run },
    );

    expect(transcript?.source).toBe("description");
    expect(transcript?.text).toContain("tomate");
  });

  it("usa la descripción cuando la transcripción es demasiado corta", async () => {
    const run = vi.fn(async (args: string[]) => {
      if (args.includes("--dump-json")) {
        return JSON.stringify({
          language: "es",
          description: "Ingredientes: tomate, cebolla y aceite de oliva.",
          subtitles: {},
          automatic_captions: { es: {} },
        });
      }

      const template = args[args.indexOf("-o") + 1];
      await writeFile(
        template.replace("%(id)s", "video").replace("%(ext)s", "vtt"),
        "WEBVTT\n\n00:00:00.000 --> 00:00:01.000\nHola\n",
      );

      return "";
    });

    const transcript = await fetchYouTubeTranscript(
      "https://youtu.be/corta",
      { run },
    );

    expect(transcript?.source).toBe("description");
  });

  it("marca el vídeo como no disponible", async () => {
    const run: TranscriptDeps["run"] = vi.fn(async () => {
      throw metadataError("ERROR: Private video. Sign in if you've been granted access");
    });

    await expect(
      fetchYouTubeTranscript("https://youtu.be/privado", { run }),
    ).rejects.toMatchObject({ code: "video_unavailable" });
  });

  it("devuelve null cuando no hay ni pistas ni descripción", async () => {
    const run: TranscriptDeps["run"] = vi.fn(async () =>
      JSON.stringify({ language: "es", subtitles: {}, automatic_captions: {} }),
    );

    await expect(
      fetchYouTubeTranscript("https://youtu.be/nada", { run }),
    ).resolves.toBeNull();
  });
});

describe("YouTubeTranscriptError", () => {
  it("expone el código de la causa", () => {
    expect(new YouTubeTranscriptError("tool_missing").code).toBe(
      "tool_missing",
    );
  });
});
