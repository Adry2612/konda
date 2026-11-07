import { describe, expect, it } from "vitest";
import { GLOSSARY_ENTRIES } from "@/lib/glossary/catalog";
import {
  filterGlossary,
  parseGlossaryQuery,
} from "@/lib/glossary/search";

describe("búsqueda del glosario", () => {
  it("interpreta la búsqueda y el filtro", () => {
    expect(parseGlossaryQuery({ q: "  saltear  " })).toEqual({
      q: "saltear",
      type: "all",
    });
    expect(parseGlossaryQuery({ type: "technique" }).type).toBe("technique");
    expect(parseGlossaryQuery({ type: "otro" }).type).toBe("all");
  });

  it("busca por término sin distinguir acentos", () => {
    const results = filterGlossary(
      GLOSSARY_ENTRIES,
      { q: "bano maria", type: "all" },
      "es",
    );

    expect(results.map((entry) => entry.id)).toContain("bano-maria");
  });

  it("busca por una palabra de la definición", () => {
    const results = filterGlossary(
      GLOSSARY_ENTRIES,
      { q: "tiras finas", type: "all" },
      "es",
    );

    expect(results.map((entry) => entry.id)).toContain("juliana");
  });

  it("filtra por vocabulario o técnicas", () => {
    const vocabulary = filterGlossary(
      GLOSSARY_ENTRIES,
      { q: "", type: "vocabulary" },
      "es",
    );
    const techniques = filterGlossary(
      GLOSSARY_ENTRIES,
      { q: "", type: "technique" },
      "es",
    );

    expect(vocabulary.length).toBeGreaterThan(0);
    expect(techniques.length).toBeGreaterThan(0);
    expect(vocabulary.every((entry) => entry.type === "vocabulary")).toBe(
      true,
    );
    expect(techniques.every((entry) => entry.type === "technique")).toBe(
      true,
    );
  });

  it("ordena alfabéticamente en el idioma activo", () => {
    const results = filterGlossary(
      GLOSSARY_ENTRIES,
      { q: "", type: "all" },
      "es",
    );
    const terms = results.map((entry) => entry.term.es);

    expect(terms).toEqual(
      [...terms].sort((left, right) => left.localeCompare(right, "es")),
    );
  });

  it("devuelve una lista vacía cuando no hay coincidencias", () => {
    expect(
      filterGlossary(
        GLOSSARY_ENTRIES,
        { q: "zzzz-no-existe", type: "all" },
        "es",
      ),
    ).toEqual([]);
  });
});
