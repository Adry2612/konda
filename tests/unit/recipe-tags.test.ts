import { describe, expect, it } from "vitest";
import { normalizeTags } from "@/lib/recipes/tags";

describe("normalizeTags", () => {
  it("conserva solo las etiquetas de la lista cerrada", () => {
    expect(
      normalizeTags(["quick", "cena", "vegetarian", "rico"]),
    ).toEqual(["quick", "vegetarian"]);
  });

  it("quita duplicados", () => {
    expect(normalizeTags(["spicy", "spicy", "sweet"])).toEqual([
      "spicy",
      "sweet",
    ]);
  });

  it("recorta a cuatro etiquetas", () => {
    expect(
      normalizeTags([
        "quick",
        "budget",
        "vegetarian",
        "vegan",
        "gluten-free",
        "spicy",
      ]),
    ).toEqual(["quick", "budget", "vegetarian", "vegan"]);
  });

  it("tolera valores que no son listas", () => {
    expect(normalizeTags(undefined)).toEqual([]);
    expect(normalizeTags("quick")).toEqual([]);
  });
});
