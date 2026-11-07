import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { splitMarkdown } from "@/lib/markdown/blocks";

describe("ejemplo documentado de importación markdown", () => {
  it("se analiza con el parser y produce dos recetas", () => {
    const doc = readFileSync("docs/markdown-import.md", "utf8");
    const examples = [...doc.matchAll(/```markdown\n([\s\S]*?)```/g)];
    const example = examples.at(-1)?.[1];

    expect(example).toBeDefined();

    const result = splitMarkdown(example ?? "");

    expect(result.blocks).toHaveLength(2);
    expect(result.blocks.map((block) => block.title)).toEqual([
      "Tortilla de patatas",
      "Croquetas de jamón",
    ]);
    expect(result.blocks[0].frontmatter.cover).toBe(
      "https://ejemplo.com/tortilla.jpg",
    );
  });
});
