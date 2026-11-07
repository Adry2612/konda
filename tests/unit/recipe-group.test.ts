import { describe, expect, it } from "vitest";
import { capitalizeIngredientName } from "@/lib/recipes/format";
import { groupRecipesByCategory } from "@/lib/recipes/group";
import type { RecipeSummary } from "@/lib/recipes/queries";

function recipe(
  id: string,
  category: RecipeSummary["category"],
  title = id,
): RecipeSummary {
  return {
    id,
    title,
    prepMinutes: 5,
    cookMinutes: 10,
    waitMinutes: null,
    servings: 4,
    servingsEstimated: false,
    difficulty: "easy",
    mealType: "dinner",
    dishType: "quick",
    category,
    cookingMethod: null,
    mainIngredient: null,
    tags: [],
    equipment: [],
    sourceUrl: null,
    sourceKind: "text",
    coverFrame: null,
    coverUrl: null,
    coverCredit: null,
    createdAt: "2026-01-01T00:00:00.000Z",
  };
}

describe("groupRecipesByCategory", () => {
  it("agrupa en el orden fijo y omite categorías vacías", () => {
    const groups = groupRecipesByCategory([
      recipe("pan", "breakfast"),
      recipe("arroz", "rice"),
      recipe("pasta", "pasta"),
    ]);

    expect(groups.map((group) => group.category)).toEqual([
      "rice",
      "pasta",
      "breakfast",
    ]);
  });

  it("mantiene el orden de llegada dentro de cada grupo", () => {
    const groups = groupRecipesByCategory([
      recipe("uno", "rice"),
      recipe("dos", "rice"),
    ]);

    expect(groups[0].recipes.map((item) => item.id)).toEqual(["uno", "dos"]);
  });

  it("devuelve vacío cuando no hay recetas", () => {
    expect(groupRecipesByCategory([])).toEqual([]);
  });
});

describe("capitalizeIngredientName", () => {
  it("pone en mayúscula la primera letra", () => {
    expect(capitalizeIngredientName("tomate")).toBe("Tomate");
    expect(capitalizeIngredientName("sal fina")).toBe("Sal fina");
  });

  it("no toca un nombre ya capitalizado", () => {
    expect(capitalizeIngredientName("Aceite de oliva")).toBe(
      "Aceite de oliva",
    );
  });

  it("respeta los espacios sobrantes", () => {
    expect(capitalizeIngredientName("  cebolla ")).toBe("Cebolla");
  });
});
