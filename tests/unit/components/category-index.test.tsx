import { render, screen } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { describe, expect, it } from "vitest";
import es from "@/messages/es.json";
import { CategoryIndex } from "@/components/recipe-book/category-index";
import type { RecipeSummary } from "@/lib/recipes/queries";

function recipe(id: string): RecipeSummary {
  return {
    id,
    title: id,
    prepMinutes: 5,
    cookMinutes: 10,
    waitMinutes: null,
    servings: 4,
    servingsEstimated: false,
    difficulty: "easy",
    mealType: "dinner",
    dishType: "quick",
    category: "rice",
    cookingMethod: "pan",
    mainIngredient: "Arroz",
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

function renderIndex(groups: Parameters<typeof CategoryIndex>[0]["groups"]) {
  return render(
    <NextIntlClientProvider locale="es" messages={es}>
      <CategoryIndex groups={groups} />
    </NextIntlClientProvider>,
  );
}

describe("CategoryIndex", () => {
  it("enlaza cada categoría presente con su recuento", () => {
    renderIndex([
      { category: "rice", recipes: [recipe("a"), recipe("b")] },
      { category: "desserts", recipes: [recipe("c")] },
    ]);

    const links = screen.getAllByRole("link");

    expect(links.map((link) => link.getAttribute("href"))).toEqual([
      "#category-rice",
      "#category-desserts",
    ]);
    expect(links[0]).toHaveTextContent("Arroces");
    expect(links[0]).toHaveTextContent("2");
    expect(links[1]).toHaveTextContent("Postres");
    expect(
      screen.getByRole("navigation", { name: "Categorías del recetario" }),
    ).toBeInTheDocument();
  });

  it("no renderiza nada sin categorías", () => {
    renderIndex([]);

    expect(screen.queryByRole("navigation")).not.toBeInTheDocument();
  });
});
