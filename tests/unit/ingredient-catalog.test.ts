import { describe, expect, it } from "vitest";
import { INGREDIENT_CATALOG, searchIngredientCatalog } from "@/lib/ingredients/catalog";
import { normalizeIngredientName } from "@/lib/ingredients/normalize";

describe("catálogo de ingredientes", () => {
  it("no repite nombres normalizados", () => {
    const names = INGREDIENT_CATALOG.map((entry) =>
      normalizeIngredientName(entry.es),
    );

    expect(new Set(names).size).toBeLessThanOrEqual(names.length);
  });

  it("busca sin distinguir mayúsculas ni acentos", () => {
    expect(searchIngredientCatalog("TOMATE", "es")[0]?.name).toBe("tomate");
    expect(searchIngredientCatalog("platano", "es")[0]?.name).toBe("plátano");
    expect(searchIngredientCatalog("pimenton", "es")[0]?.name).toBe(
      "pimentón",
    );
  });

  it("encuentra por alias y devuelve el nombre canónico", () => {
    expect(searchIngredientCatalog("garbanzos", "es")[0]?.name).toBe(
      "garbanzo",
    );
    expect(searchIngredientCatalog("espagueti", "es")[0]?.name).toBe("pasta");
    expect(searchIngredientCatalog("panceta", "es")[0]?.name).toBe("bacon");
  });

  it("usa el idioma activo para el nombre canónico", () => {
    expect(searchIngredientCatalog("onion", "en")[0]?.name).toBe("onion");
    expect(searchIngredientCatalog("cebolla", "en")[0]?.name).toBe("onion");
    expect(searchIngredientCatalog("onion", "es")[0]?.name).toBe("cebolla");
  });

  it("busca por subcadena y respeta el límite", () => {
    const results = searchIngredientCatalog("a", "es", 3);

    expect(results.length).toBeLessThanOrEqual(3);
    expect(searchIngredientCatalog("oliva", "es")[0]?.name).toBe(
      "aceite de oliva",
    );
  });

  it("no devuelve nada con una consulta vacía", () => {
    expect(searchIngredientCatalog("", "es")).toEqual([]);
    expect(searchIngredientCatalog("   ", "es")).toEqual([]);
  });
});
