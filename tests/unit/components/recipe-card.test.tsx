import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import type { RecipeSummary } from "@/lib/recipes/queries";

vi.mock("next-intl/server", () => ({
  getTranslations: async (namespace: string) => {
    return (key: string) => `${namespace}.${key}`;
  },
}));

const { RecipeCard } = await import("@/components/library/recipe-card");

function recipe(overrides: Partial<RecipeSummary> = {}): RecipeSummary {
  return {
    id: "r1",
    title: "Pollo al horno",
    prepMinutes: 15,
    cookMinutes: 45,
    waitMinutes: 120,
    servings: 4,
    servingsEstimated: false,
    difficulty: "easy",
    mealType: "dinner",
    dishType: "quick",
    foodType: null,
    isFit: false,
    category: "meat",
    cookingMethod: "oven",
    mainIngredient: "Pollo",
    tags: [],
    equipment: [],
    sourceUrl: null,
    sourceKind: "text",
    coverFrame: null,
    coverUrl: null,
    coverCredit: null,
    createdAt: "2026-01-01T00:00:00.000Z",
    ...overrides,
  };
}

describe("RecipeCard", () => {
  it("muestra el tiempo activo y los comensales", async () => {
    render(await RecipeCard({ recipe: recipe() }));

    expect(screen.getByText("library.cardTime")).toBeInTheDocument();
    expect(screen.getByText("library.cardServings")).toBeInTheDocument();
  });

  it("muestra la clasificación básica", async () => {
    render(await RecipeCard({ recipe: recipe() }));

    expect(
      screen.getByText("recipe.cookingMethod.oven"),
    ).toBeInTheDocument();
    expect(screen.getByText("Pollo")).toBeInTheDocument();
  });

  it("muestra el tipo de comida y el indicador fit", async () => {
    render(
      await RecipeCard({ recipe: recipe({ foodType: "sweet", isFit: true }) }),
    );

    expect(screen.getByText("recipe.foodType.sweet")).toBeInTheDocument();
    expect(screen.getByText("recipe.fit")).toBeInTheDocument();
  });

  it("muestra las etiquetas curadas como texto", async () => {
    render(await RecipeCard({ recipe: recipe({ tags: ["quick"] }) }));

    expect(screen.getByText("recipe.tag.quick")).toBeInTheDocument();
  });

  it("muestra la miniatura guardada de una receta social", async () => {
    render(
      await RecipeCard({
        recipe: recipe({
          sourceKind: "tiktok",
          sourceUrl: "https://www.tiktok.com/@chef/video/123",
          coverUrl:
            "https://demo.supabase.co/storage/v1/object/public/recipe-covers/u/r.jpg",
        }),
      }),
    );

    const image = screen.getByAltText("library.thumbnailAlt");

    expect(image.getAttribute("src")).toContain("recipe-covers");
  });

  it("muestra la portada importada de una receta sin vídeo", async () => {
    render(
      await RecipeCard({
        recipe: recipe({
          coverUrl:
            "https://demo.supabase.co/storage/v1/object/public/recipe-covers/u/r.jpg",
        }),
      }),
    );

    const image = screen.getByAltText("library.thumbnailAlt");

    expect(image.getAttribute("src")).toContain("recipe-covers");
  });

  it("no deja hueco de imagen si una receta social no tiene miniatura", async () => {
    render(
      await RecipeCard({
        recipe: recipe({
          sourceKind: "instagram",
          sourceUrl: "https://www.instagram.com/reel/Cx3fO5WoWo5/",
        }),
      }),
    );

    expect(screen.queryByAltText("library.thumbnailAlt")).not.toBeInTheDocument();
  });

  it("oculta la miniatura rota y mantiene la tarjeta legible", async () => {
    render(
      await RecipeCard({
        recipe: recipe({
          sourceKind: "tiktok",
          sourceUrl: "https://www.tiktok.com/@chef/video/123",
          coverUrl:
            "https://demo.supabase.co/storage/v1/object/public/recipe-covers/u/r.jpg",
        }),
      }),
    );

    fireEvent.error(screen.getByAltText("library.thumbnailAlt"));

    expect(screen.queryByAltText("library.thumbnailAlt")).not.toBeInTheDocument();
    expect(screen.getByText("Pollo al horno")).toBeInTheDocument();
  });

  it("cae a las etiquetas antiguas si la receta no tiene clasificación", async () => {
    render(
      await RecipeCard({
        recipe: recipe({
          cookingMethod: null,
          mainIngredient: null,
          tags: ["cena", "horno"],
        }),
      }),
    );

    expect(screen.getByText("cena")).toBeInTheDocument();
    expect(screen.getByText("horno")).toBeInTheDocument();
    expect(
      screen.queryByText(/recipe\.cookingMethod/),
    ).not.toBeInTheDocument();
  });
});
