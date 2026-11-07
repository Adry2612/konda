import { describe, expect, it } from "vitest";
import {
  frontmatterString,
  leadingFrontmatter,
  parseFrontmatter,
} from "@/lib/markdown/frontmatter";

describe("frontmatter markdown", () => {
  it("lee título, portada e imagen entre comillas", () => {
    const result = parseFrontmatter(
      [
        "---",
        'title: "Tortilla de patatas"',
        "cover: 'https://ejemplo.com/tortilla.jpg'",
        "image: https://ejemplo.com/otra.jpg",
        "---",
        "# Receta",
        "Contenido",
      ].join("\n"),
    );

    expect(result.malformed).toBe(false);
    expect(frontmatterString(result.values, "title")).toBe(
      "Tortilla de patatas",
    );
    expect(frontmatterString(result.values, "cover")).toBe(
      "https://ejemplo.com/tortilla.jpg",
    );
    expect(frontmatterString(result.values, "image")).toBe(
      "https://ejemplo.com/otra.jpg",
    );
    expect(result.body).toContain("# Receta");
  });

  it("conserva las claves desconocidas y las listas simples", () => {
    const result = parseFrontmatter(
      ["---", "title: Croquetas", "tags:", "  - aperitivo", "  - frito", "---", "Cuerpo"].join(
        "\n",
      ),
    );

    expect(result.values.tags).toEqual(["aperitivo", "frito"]);
    expect(frontmatterString(result.values, "title")).toBe("Croquetas");
  });

  it("ignora comentarios y líneas que no son clave-valor", () => {
    const result = parseFrontmatter(
      ["---", "# comentario", "esto no es yaml", "title: Crema", "---", "Cuerpo"].join(
        "\n",
      ),
    );

    expect(result.values.title).toBe("Crema");
  });

  it("marca como malformado un frontmatter sin cierre", () => {
    const result = parseFrontmatter(
      ["---", "title: Sin cierre", "Cuerpo"].join("\n"),
    );

    expect(result.malformed).toBe(true);
    expect(result.body).toContain("title: Sin cierre");
  });

  it("detecta el bloque inicial sin interpretarlo", () => {
    const value = leadingFrontmatter(
      ["---", "title: Uno", "---", "Texto"].join("\n"),
    );

    expect(value).toBe(["---", "title: Uno", "---"].join("\n"));
    expect(leadingFrontmatter("Texto sin frontmatter")).toBeNull();
  });
});
