import { describe, expect, it } from "vitest";
import {
  isYouTubeShort,
  youTubeEmbedUrl,
  youTubeThumbnailUrl,
  youTubeVideoId,
} from "@/lib/recipes/youtube";
import {
  coverCandidates,
  coverFallbackUrls,
  coverSources,
} from "@/lib/media/youtube-covers";

describe("youTubeVideoId", () => {
  it.each([
    ["https://www.youtube.com/watch?v=dQw4w9WgXcQ", "dQw4w9WgXcQ"],
    ["https://youtube.com/watch?v=dQw4w9WgXcQ&t=42s", "dQw4w9WgXcQ"],
    ["https://www.youtube.com/shorts/00RriFTC-no", "00RriFTC-no"],
    ["https://www.youtube.com/embed/dQw4w9WgXcQ?si=abc", "dQw4w9WgXcQ"],
    ["https://www.youtube.com/live/dQw4w9WgXcQ", "dQw4w9WgXcQ"],
    ["https://youtu.be/dQw4w9WgXcQ?t=10", "dQw4w9WgXcQ"],
    ["https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ", "dQw4w9WgXcQ"],
    ["https://m.youtube.com/watch?v=dQw4w9WgXcQ", "dQw4w9WgXcQ"],
  ])("reconoce %s", (url, expected) => {
    expect(youTubeVideoId(url)).toBe(expected);
  });

  it.each([
    ["https://example.com/watch?v=dQw4w9WgXcQ"],
    ["https://www.youtube.com/"],
    ["https://www.youtube.com/watch?v=corto"],
    ["https://www.youtube.com/shorts/"],
    ["no es una url"],
    ["https://www.youtube.com/channel/UC123"],
  ])("devuelve null para %s", (url) => {
    expect(youTubeVideoId(url)).toBeNull();
  });
});

describe("isYouTubeShort", () => {
  it("detecta los Shorts", () => {
    expect(
      isYouTubeShort("https://www.youtube.com/shorts/00RriFTC-no"),
    ).toBe(true);
  });

  it("no marca como Short un vídeo normal", () => {
    expect(
      isYouTubeShort("https://www.youtube.com/watch?v=dQw4w9WgXcQ"),
    ).toBe(false);
  });
});

describe("URLs derivadas", () => {
  it("usa la miniatura 16:9 de YouTube", () => {
    expect(youTubeThumbnailUrl("dQw4w9WgXcQ")).toBe(
      "https://i.ytimg.com/vi/dQw4w9WgXcQ/mqdefault.jpg",
    );
  });

  it("usa el dominio sin cookies para el reproductor", () => {
    expect(youTubeEmbedUrl("dQw4w9WgXcQ")).toBe(
      "https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ",
    );
  });
});

describe("portadas del vídeo", () => {
  const id = "dQw4w9WgXcQ";

  it("ofrece la miniatura de alta resolución y tres fotogramas", () => {
    expect(coverCandidates(id).map((candidate) => candidate.frame)).toEqual([
      "maxres",
      "hq1",
      "hq2",
      "hq3",
    ]);
    expect(coverCandidates(id)[0].url).toBe(
      `https://i.ytimg.com/vi/${id}/maxresdefault.jpg`,
    );
  });

  it("recorre la cascada de respaldo", () => {
    expect(coverFallbackUrls(id)).toEqual([
      `https://i.ytimg.com/vi/${id}/maxresdefault.jpg`,
      `https://i.ytimg.com/vi/${id}/sddefault.jpg`,
      `https://i.ytimg.com/vi/${id}/hqdefault.jpg`,
      `https://i.ytimg.com/vi/${id}/mqdefault.jpg`,
    ]);
  });

  it("empieza por la variante elegida y no repite fuentes", () => {
    const sources = coverSources(id, "hq2");

    expect(sources[0]).toBe(`https://i.ytimg.com/vi/${id}/hq2.jpg`);
    expect(new Set(sources).size).toBe(sources.length);
    expect(coverSources(id, null)[0]).toContain("maxresdefault");
  });
});
