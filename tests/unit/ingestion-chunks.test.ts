import { describe, expect, it } from "vitest";
import {
  CHUNK_CHARS,
  MAX_EXTRACTION_UNITS,
  planExtractionUnits,
} from "@/lib/ingestion/chunks";
import { MAX_TRANSCRIPT_CHARS } from "@/lib/ingestion/youtube-transcript";

function sentences(count: number): string {
  return Array.from(
    { length: count },
    (_, index) => `Esta es la frase numero ${index + 1} de la receta.`,
  ).join(" ");
}

describe("planExtractionUnits", () => {
  it("deja una sola unidad cuando la transcripción es corta", () => {
    const plan = planExtractionUnits({ text: sentences(8) });

    expect(plan.units).toHaveLength(1);
    expect(plan.truncated).toBe(false);
  });

  it("usa los capítulos cuando existen y cubren el texto", () => {
    const first = sentences(40);
    const second = sentences(30);
    const plan = planExtractionUnits({
      text: `${first} ${second}`,
      chapters: [
        { title: "Primera receta", text: first },
        { title: "Segunda receta", text: second },
      ],
    });

    expect(plan.units.map((unit) => unit.title)).toEqual([
      "Primera receta",
      "Segunda receta",
    ]);
    expect(plan.units.every((unit) => unit.text.length > 0)).toBe(true);
  });

  it("trocea sin capítulos y corta al final de una frase", () => {
    const text = sentences(1_200);
    const plan = planExtractionUnits({ text });

    expect(plan.units.length).toBeGreaterThan(1);
    expect(plan.truncated).toBe(false);

    for (const unit of plan.units.slice(0, -1)) {
      expect(unit.text.endsWith(".") || unit.text.endsWith("\\n")).toBe(true);
      expect(unit.text.length).toBeLessThanOrEqual(CHUNK_CHARS);
    }
  });

  it("solapa fragmentos para no perder una receta a caballo", () => {
    const text = sentences(1_200);
    const plan = planExtractionUnits({ text });

    for (let index = 1; index < plan.units.length; index += 1) {
      const previous = plan.units[index - 1].text;
      const current = plan.units[index].text;
      const tail = previous.slice(-120);

      expect(current.startsWith(tail) || current.includes(tail.slice(40))).toBe(
        true,
      );
    }
  });

  it("no supera el máximo de unidades", () => {
    const text = "palabra ".repeat(40_000);
    const plan = planExtractionUnits({ text });

    expect(plan.units.length).toBeLessThanOrEqual(MAX_EXTRACTION_UNITS);
  });

  it("marca la fuente cuando supera el máximo procesable", () => {
    const text = "palabra ".repeat(Math.ceil(MAX_TRANSCRIPT_CHARS / 8) + 1_000);
    const plan = planExtractionUnits({ text });

    expect(plan.truncated).toBe(true);
    expect(plan.units.length).toBeLessThanOrEqual(MAX_EXTRACTION_UNITS);
  });

  it("devuelve un plan vacío sin texto", () => {
    expect(planExtractionUnits({ text: "   " })).toEqual({
      units: [],
      truncated: false,
    });
  });
});
