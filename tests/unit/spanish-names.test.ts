import { describe, expect, it } from "vitest";
import {
  applySpanishName,
  applySpanishNames,
  spanishNameFor,
} from "@/lib/recipes/spanish-names";
import type { RecipeIngredient } from "@/lib/schemas/recipe";

function ingredient(
  name: string,
  overrides: Partial<RecipeIngredient> = {},
): RecipeIngredient {
  return {
    name,
    quantity: 1,
    unit: "unidad",
    note: null,
    firstStep: null,
    ...overrides,
  };
}

describe("spanishNameFor", () => {
  it("traduce el corte de carne regional", () => {
    expect(spanishNameFor("Asado de tira")).toBe("Costillas de ternera");
  });

  it.each([
    ["Palta", "Aguacate"],
    ["Choclo", "Maíz"],
    ["Frutilla", "Fresa"],
    ["Papa", "Patata"],
    ["Maní", "Cacahuete"],
    ["Camarones", "Gambas"],
    ["Carne molida", "Carne picada"],
  ])("traduce «%s» a «%s»", (from, to) => {
    expect(spanishNameFor(from)).toBe(to);
  });

  it("reconoce plurales sencillos", () => {
    expect(spanishNameFor("Paltas")).toBe("Aguacate");
    expect(spanishNameFor("Porotos")).toBe("Alubia");
  });

  it("no cambia un nombre que ya es habitual en España", () => {
    expect(spanishNameFor("Tomate")).toBeNull();
    expect(spanishNameFor("Aceite de oliva")).toBeNull();
  });
});

describe("applySpanishName", () => {
  it("no guarda el nombre original en la nota", () => {
    expect(applySpanishName(ingredient("Palta"))).toMatchObject({
      name: "Aguacate",
      note: null,
    });
  });

  it("no pisa una nota existente", () => {
    expect(
      applySpanishName(ingredient("Palta", { note: "en láminas" })),
    ).toMatchObject({
      name: "Aguacate",
      note: "en láminas",
    });
  });

  it("deja intacto un ingrediente que ya usa el nombre español", () => {
    const original = ingredient("Tomate", { note: null });

    expect(applySpanishName(original)).toBe(original);
  });

  it("aplica el glosario a una lista completa", () => {
    expect(
      applySpanishNames([
        ingredient("Choclo"),
        ingredient("Frutilla"),
        ingredient("Sal"),
      ]).map((item) => item.name),
    ).toEqual(["Maíz", "Fresa", "Sal"]);
  });
});
