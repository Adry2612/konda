import { describe, expect, it } from "vitest";
import { firstMarkdownImage, splitMarkdown } from "@/lib/markdown/blocks";

describe("división de markdown en recetas", () => {
  it("crea una receta por encabezado de nivel uno o dos", () => {
    const result = splitMarkdown(
      [
        "# Tortilla",
        "Ingredientes y pasos.",
        "## Croquetas",
        "Otra receta.",
        "## Salmorejo",
        "Otra más.",
      ].join("\n"),
    );

    expect(result.blocks).toHaveLength(3);
    expect(result.blocks.map((block) => block.title)).toEqual([
      "Tortilla",
      "Croquetas",
      "Salmorejo",
    ]);
    expect(result.truncated).toBe(false);
  });

  it("ignora el preámbulo anterior a la primera receta", () => {
    const result = splitMarkdown(
      ["Introducción sin receta.", "", "# Receta", "Cuerpo"].join("\n"),
    );

    expect(result.blocks).toHaveLength(1);
    expect(result.blocks[0].title).toBe("Receta");
  });

  it("usa separadores cuando no hay encabezados", () => {
    const result = splitMarkdown(
      [
        "Tortilla",
        "Ingredientes.",
        "",
        "---",
        "",
        "Croquetas",
        "Ingredientes.",
      ].join("\n"),
    );

    expect(result.blocks).toHaveLength(2);
    expect(result.blocks.map((block) => block.title)).toEqual([
      "Tortilla",
      "Croquetas",
    ]);
  });

  it("aplica el frontmatter inicial al primer bloque", () => {
    const result = splitMarkdown(
      [
        "---",
        "title: Tortilla de patatas",
        "cover: https://ejemplo.com/tortilla.jpg",
        "---",
        "# Tortilla",
        "Cuerpo.",
        "# Croquetas",
        "Cuerpo.",
      ].join("\n"),
    );

    expect(result.blocks[0].title).toBe("Tortilla de patatas");
    expect(result.blocks[0].frontmatter.cover).toBe(
      "https://ejemplo.com/tortilla.jpg",
    );
    expect(result.blocks[1].title).toBe("Croquetas");
    expect(result.blocks[1].frontmatter.cover).toBeUndefined();
  });

  it("admite frontmatter al inicio de cada bloque", () => {
    const result = splitMarkdown(
      [
        "---",
        "title: Uno",
        "---",
        "# Receta uno",
        "Cuerpo.",
        "---",
        "title: Dos",
        "---",
        "# Receta dos",
        "Cuerpo.",
      ].join("\n"),
    );

    expect(result.blocks.map((block) => block.title)).toEqual(["Uno", "Dos"]);
  });

  it("no divide por encabezados dentro de un bloque de código", () => {
    const result = splitMarkdown(
      [
        "# Receta",
        "```",
        "# esto es código",
        "```",
        "Cuerpo.",
      ].join("\n"),
    );

    expect(result.blocks).toHaveLength(1);
  });

  it("devuelve una lista vacía para un archivo vacío", () => {
    expect(splitMarkdown("   \n\n ")).toEqual({
      blocks: [],
      truncated: false,
    });
  });

  it("limita el archivo a cincuenta recetas", () => {
    const recipes = Array.from(
      { length: 51 },
      (_, index) => `# Receta ${index + 1}\nCuerpo.`,
    );
    const result = splitMarkdown(recipes.join("\n"));

    expect(result.blocks).toHaveLength(50);
    expect(result.truncated).toBe(true);
  });

  it("extrae la primera imagen markdown del bloque", () => {
    expect(
      firstMarkdownImage("Texto\n![Portada](https://ejemplo.com/foto.jpg)\n"),
    ).toBe("https://ejemplo.com/foto.jpg");
    expect(firstMarkdownImage("Texto sin imagen")).toBeNull();
  });

  it("extrae una imagen HTML o una URL entre ángulos", () => {
    expect(
      firstMarkdownImage('<p><img src="https://ejemplo.com/foto.webp" /></p>'),
    ).toBe("https://ejemplo.com/foto.webp");
    expect(
      firstMarkdownImage("![Portada](<https://ejemplo.com/mi foto.jpg>)"),
    ).toBe("https://ejemplo.com/mi foto.jpg");
  });

  it("resuelve imágenes por referencia", () => {
    expect(
      firstMarkdownImage(
        [
          "Texto",
          "![Portada][foto]",
          "",
          "[foto]: https://ejemplo.com/foto.png",
        ].join("\n"),
      ),
    ).toBe("https://ejemplo.com/foto.png");
    expect(
      firstMarkdownImage(
        ["![foto]", "", "[foto]: https://ejemplo.com/foto.jpg"].join("\n"),
      ),
    ).toBe("https://ejemplo.com/foto.jpg");
  });

  it("usa la imagen del preámbulo como portada de la primera receta", () => {
    const result = splitMarkdown(
      [
        "![Portada](https://ejemplo.com/portada.jpg)",
        "",
        "# Tortilla",
        "Cuerpo.",
        "# Croquetas",
        "Cuerpo.",
      ].join("\n"),
    );

    expect(result.blocks[0].frontmatter.cover).toBe(
      "https://ejemplo.com/portada.jpg",
    );
    expect(result.blocks[1].frontmatter.cover).toBeUndefined();
  });

  it("ignora el BOM al inicio del archivo", () => {
    const result = splitMarkdown(
      [
        "\uFEFF---",
        "title: Tortilla",
        "cover: https://ejemplo.com/tortilla.jpg",
        "---",
        "# Tortilla",
        "Cuerpo.",
      ].join("\n"),
    );

    expect(result.blocks[0].title).toBe("Tortilla");
    expect(result.blocks[0].frontmatter.cover).toBe(
      "https://ejemplo.com/tortilla.jpg",
    );
  });
});
