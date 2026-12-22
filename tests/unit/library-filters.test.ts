import { describe, expect, it } from "vitest";
import {
  filtersToParams,
  hasActiveFilters,
  parseLibraryFilters,
} from "@/lib/recipes/filters";

describe("parseLibraryFilters", () => {
  it("acepta filtros válidos", () => {
    expect(
      parseLibraryFilters({
        q: "  ramen ",
        meal: "dinner",
        dish: "spoon",
        food: "savory",
        fit: "1",
        category: "rice",
        max: "30",
      }),
    ).toEqual({
      search: "ramen",
      mealType: "dinner",
      dishType: "spoon",
      foodType: "savory",
      isFit: true,
      category: "rice",
      maxMinutes: 30,
    });
  });

  it("ignora valores fuera del catálogo", () => {
    expect(
      parseLibraryFilters({
        meal: "brunch",
        dish: "postre",
        food: "picante",
        category: "pizza",
        max: "90",
      }),
    ).toEqual({
      search: "",
      mealType: null,
      dishType: null,
      foodType: null,
      isFit: false,
      category: null,
      maxMinutes: null,
    });
  });

  it("toma el primer valor cuando el parámetro se repite", () => {
    expect(parseLibraryFilters({ meal: ["lunch", "dinner"] }).mealType).toBe(
      "lunch",
    );
  });

  it("limita la búsqueda a 120 caracteres", () => {
    const result = parseLibraryFilters({ q: "a".repeat(200) });

    expect(result.search).toHaveLength(120);
  });

  it("serializa solo los filtros activos", () => {
    const params = filtersToParams({
      search: "sal",
      mealType: null,
      dishType: "quick",
      foodType: "sweet",
      isFit: true,
      category: "salads",
      maxMinutes: 15,
    });

    expect(params.toString()).toBe(
      "q=sal&dish=quick&food=sweet&fit=1&category=salads&max=15",
    );
  });

  it("detecta si hay filtros activos", () => {
    expect(
      hasActiveFilters({
        search: "",
        mealType: null,
        dishType: null,
        foodType: null,
        isFit: false,
        category: null,
        maxMinutes: null,
      }),
    ).toBe(false);
    expect(
      hasActiveFilters({
        search: "",
        mealType: "lunch",
        dishType: null,
        foodType: null,
        isFit: false,
        category: null,
        maxMinutes: null,
      }),
    ).toBe(true);
    expect(
      hasActiveFilters({
        search: "",
        mealType: null,
        dishType: null,
        foodType: null,
        isFit: true,
        category: null,
        maxMinutes: null,
      }),
    ).toBe(true);
    expect(
      hasActiveFilters({
        search: "",
        mealType: null,
        dishType: null,
        foodType: null,
        isFit: false,
        category: "desserts",
        maxMinutes: null,
      }),
    ).toBe(true);
  });
});
