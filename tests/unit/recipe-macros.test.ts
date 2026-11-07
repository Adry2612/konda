import { describe, expect, it } from "vitest";
import {
  availableMacroViews,
  macrosFor,
} from "@/lib/recipes/macros";
import type { RecipeMacros } from "@/lib/schemas/recipe";

const macros: RecipeMacros = {
  kcal: 120,
  protein: 6,
  carbs: 10,
  fat: 4,
  estimated: true,
  basis: "per100g",
  totalGrams: 1200,
};

describe("macrosFor", () => {
  it("devuelve los valores originales por 100 g", () => {
    expect(macrosFor(macros, 4, "per100g")).toEqual({
      kcal: 120,
      protein: 6,
      carbs: 10,
      fat: 4,
    });
  });

  it("multiplica por el peso total para la vista total", () => {
    expect(macrosFor(macros, 4, "total")).toEqual({
      kcal: 1440,
      protein: 72,
      carbs: 120,
      fat: 48,
    });
  });

  it("reparte el total entre los comensales para la ración", () => {
    expect(macrosFor(macros, 4, "serving")).toEqual({
      kcal: 360,
      protein: 18,
      carbs: 30,
      fat: 12,
    });
  });

  it("no ofrece total ni ración sin peso total", () => {
    const noWeight = { ...macros, totalGrams: null };

    expect(macrosFor(noWeight, 4, "total")).toBeNull();
    expect(macrosFor(noWeight, 4, "serving")).toBeNull();
    expect(macrosFor(noWeight, 4, "per100g")).not.toBeNull();
  });

  it("no ofrece ración sin comensales conocidos", () => {
    expect(macrosFor(macros, null, "serving")).toBeNull();
    expect(macrosFor(macros, null, "total")).not.toBeNull();
  });

  it("no convierte macros antiguas sin base", () => {
    const legacy: RecipeMacros = { ...macros, basis: "legacy" };

    expect(macrosFor(legacy, 4, "total")).toBeNull();
    expect(macrosFor(legacy, 4, "serving")).toBeNull();
  });

  it("redondea los gramos a un decimal", () => {
    const odd: RecipeMacros = { ...macros, protein: 3.33, totalGrams: 250 };

    expect(macrosFor(odd, 3, "serving")?.protein).toBe(2.8);
  });
});

describe("availableMacroViews", () => {
  it("habilita las tres vistas con peso y comensales", () => {
    expect(availableMacroViews(macros, 4)).toEqual({
      per100g: true,
      serving: true,
      total: true,
    });
  });

  it("deshabilita ración y total según los datos que falten", () => {
    expect(availableMacroViews({ ...macros, totalGrams: null }, 4)).toEqual({
      per100g: true,
      serving: false,
      total: false,
    });
    expect(availableMacroViews(macros, null)).toEqual({
      per100g: true,
      serving: false,
      total: true,
    });
  });

  it("deshabilita las vistas convertidas en macros antiguas", () => {
    expect(
      availableMacroViews({ ...macros, basis: "legacy" }, 4),
    ).toEqual({
      per100g: true,
      serving: false,
      total: false,
    });
  });
});
