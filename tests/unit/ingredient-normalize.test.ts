import { describe, expect, it } from "vitest";
import { normalizeIngredientName } from "@/lib/ingredients/normalize";

describe("normalizeIngredientName", () => {
  it("pasa a minúsculas y quita acentos", () => {
    expect(normalizeIngredientName("Jamón")).toBe("jamon");
    expect(normalizeIngredientName("  AZÚCAR  ")).toBe("azucar");
  });

  it("singulariza plurales españoles", () => {
    expect(normalizeIngredientName("Tomates")).toBe("tomate");
    expect(normalizeIngredientName("Fideos")).toBe("fideo");
    expect(normalizeIngredientName("Jamones")).toBe("jamon");
    expect(normalizeIngredientName("Nueces")).toBe("nuez");
    expect(normalizeIngredientName("Limones")).toBe("limon");
  });

  it("singulariza plurales ingleses", () => {
    expect(normalizeIngredientName("eggs")).toBe("egg");
    expect(normalizeIngredientName("tomatoes")).toBe("tomato");
    expect(normalizeIngredientName("berries")).toBe("berry");
    expect(normalizeIngredientName("dishes")).toBe("dish");
  });

  it("deja intactas las palabras que no son plurales", () => {
    expect(normalizeIngredientName("sal")).toBe("sal");
    expect(normalizeIngredientName("aceite de oliva")).toBe("aceite de oliva");
    expect(normalizeIngredientName("arroz")).toBe("arroz");
  });

  it("solo modifica la última palabra de una expresión", () => {
    expect(normalizeIngredientName("Aceitunas negras")).toBe(
      "aceitunas negra",
    );
  });

  it("devuelve cadena vacía para entradas vacías", () => {
    expect(normalizeIngredientName("   ")).toBe("");
  });
});
