import { describe, expect, it } from "vitest";
import {
  GLOSSARY_CATALOG_VERSION,
  GLOSSARY_ENTRIES,
  type GlossaryEntry,
} from "@/lib/glossary/catalog";

const entries: readonly GlossaryEntry[] = GLOSSARY_ENTRIES;

describe("catálogo del glosario", () => {
  it("tiene entre 35 y 45 entradas", () => {
    expect(entries.length).toBeGreaterThanOrEqual(35);
    expect(entries.length).toBeLessThanOrEqual(45);
  });

  it("declara una versión", () => {
    expect(GLOSSARY_CATALOG_VERSION).toMatch(/^\d{4}-\d{2}-\d{2}\.\d+$/);
  });

  it("usa ids únicos", () => {
    const ids = entries.map((entry) => entry.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("tiene término, alias y definición en ambos idiomas", () => {
    for (const entry of entries) {
      for (const locale of ["es", "en"] as const) {
        expect(entry.term[locale].trim().length, entry.id).toBeGreaterThan(0);
        expect(
          entry.definition[locale].trim().length,
          entry.id,
        ).toBeGreaterThan(20);
        expect(Array.isArray(entry.aliases[locale]), entry.id).toBe(true);
      }
    }
  });

  it("clasifica cada entrada como vocabulario o técnica", () => {
    for (const entry of entries) {
      expect(["vocabulary", "technique"]).toContain(entry.type);
      expect([
        "prep",
        "cut",
        "heat",
        "texture",
        "seasoning",
      ]).toContain(entry.category);
    }
  });

  it("cubre vocabulario y técnicas", () => {
    expect(entries.some((entry) => entry.type === "vocabulary")).toBe(true);
    expect(entries.some((entry) => entry.type === "technique")).toBe(true);
  });

  it("solo las técnicas pueden tener un vídeo de ejemplo válido", () => {
    const withVideo = entries.filter((entry) => entry.video);

    expect(withVideo.length).toBeGreaterThan(0);

    for (const entry of withVideo) {
      expect(entry.type, entry.id).toBe("technique");
      expect(entry.video?.provider, entry.id).toBe("youtube");
      expect(entry.video?.id, entry.id).toMatch(/^[A-Za-z0-9_-]{11}$/);
      expect(entry.video?.title.es.trim().length, entry.id).toBeGreaterThan(0);
      expect(entry.video?.title.en.trim().length, entry.id).toBeGreaterThan(0);
      expect(entry.video?.author.trim().length, entry.id).toBeGreaterThan(0);

      if (entry.video?.startSeconds !== undefined) {
        expect(entry.video.startSeconds, entry.id).toBeGreaterThanOrEqual(0);
      }

      if (entry.video?.endSeconds !== undefined) {
        expect(entry.video.endSeconds, entry.id).toBeGreaterThan(
          entry.video.startSeconds ?? 0,
        );
      }
    }
  });

  it("tiene 42 entradas tras la ampliación", () => {
    expect(entries).toHaveLength(42);
  });

  it("incluye los cinco términos clásicos sin vídeo", () => {
    const classicIds = [
      "mirepoix",
      "macedonia",
      "batonnet",
      "tourne",
      "paysanne",
    ];

    for (const id of classicIds) {
      const entry = entries.find((item) => item.id === id);

      expect(entry, id).toBeDefined();
      expect(entry?.video, id).toBeUndefined();
    }
  });

  it("reconoce mirapoix como alias de mirepoix", () => {
    const entry = entries.find((item) => item.id === "mirepoix");

    expect(entry?.aliases.es).toContain("mirapoix");
    expect(entry?.aliases.en).toContain("mirapoix");
  });

  it("usa la versión 2026-11-07.1", () => {
    expect(GLOSSARY_CATALOG_VERSION).toBe("2026-11-07.1");
  });
});
