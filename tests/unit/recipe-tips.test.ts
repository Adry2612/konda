import { describe, expect, it } from "vitest";
import {
  normalizeTips,
  withNormalizedTips,
  withNormalizedTipsPayload,
} from "@/lib/recipes/tips";
import { MAX_TIP_LENGTH } from "@/lib/schemas/recipe";

describe("consejos de receta", () => {
  it("normaliza una lista válida y elimina duplicados", () => {
    expect(
      normalizeTips([" No amases de más. ", "no amases de más.", "Deja reposar."]),
    ).toEqual(["No amases de más.", "Deja reposar."]);
  });

  it("descarta valores que no son texto y textos demasiado largos", () => {
    expect(
      normalizeTips([42, null, "x".repeat(MAX_TIP_LENGTH + 1), "Útil"]),
    ).toEqual(["Útil"]);
  });

  it("limita la lista a cinco consejos", () => {
    expect(
      normalizeTips(Array.from({ length: 8 }, (_, index) => `Consejo ${index}`)),
    ).toHaveLength(5);
  });

  it("devuelve una lista vacía si el campo falta o no es un array", () => {
    expect(normalizeTips(undefined)).toEqual([]);
    expect(normalizeTips("consejo")).toEqual([]);
  });

  it("normaliza el objeto y la envoltura de la IA sin mutarlos", () => {
    const recipe = { title: "Tortilla", tips: "no es una lista" };
    const payload = { recipes: [recipe] };

    expect(withNormalizedTips(recipe)).toEqual({
      title: "Tortilla",
      tips: [],
    });
    expect(withNormalizedTipsPayload(payload)).toEqual({
      recipes: [{ title: "Tortilla", tips: [] }],
    });
    expect(recipe.tips).toBe("no es una lista");
  });
});
