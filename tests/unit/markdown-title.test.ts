import { describe, expect, it } from "vitest";
import { contentHash, resolveBlockTitle } from "@/lib/markdown/title";

describe("título y huella de un bloque markdown", () => {
  it("prioriza el título del frontmatter", () => {
    expect(
      resolveBlockTitle({ title: "Tortilla de patatas" }, "# Otra cosa\nTexto"),
    ).toBe("Tortilla de patatas");
  });

  it("usa el encabezado cuando no hay frontmatter", () => {
    expect(resolveBlockTitle({}, "## Croquetas\nTexto")).toBe("Croquetas");
  });

  it("usa la primera línea con contenido si no hay encabezado", () => {
    expect(resolveBlockTitle({}, "Salmorejo\nIngredientes.")).toBe("Salmorejo");
  });

  it("no inventa un título si el bloque está vacío", () => {
    expect(resolveBlockTitle({}, "   \n\n")).toBeNull();
  });

  it("produce la misma huella con espacios distintos", () => {
    expect(contentHash("Tortilla", "Ingredientes.\nPasos.")).toBe(
      contentHash("Tortilla", " Ingredientes.   \n  Pasos.  "),
    );
  });

  it("produce huellas distintas para recetas distintas", () => {
    expect(contentHash("Tortilla", "Ingredientes.")).not.toBe(
      contentHash("Croquetas", "Ingredientes."),
    );
  });
});
