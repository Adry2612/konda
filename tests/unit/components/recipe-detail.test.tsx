import { render, screen } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { beforeEach, describe, expect, it, vi } from "vitest";
import es from "@/messages/es.json";
import en from "@/messages/en.json";
import type { RecipeDetail } from "@/lib/recipes/queries";

const mocks = vi.hoisted(() => ({
  getRecipe: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  notFound: () => {
    throw new Error("notFound");
  },
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
}));

vi.mock("next-intl/server", () => ({
  getTranslations: async (namespace: string) => {
    return (key: string) => `${namespace}.${key}`;
  },
  getLocale: async () => "es",
}));

vi.mock("@/lib/recipes/queries", () => ({
  getRecipe: mocks.getRecipe,
}));

vi.mock("@/lib/pairings/queries", () => ({
  getPairing: vi.fn().mockResolvedValue(null),
}));

vi.mock("@/app/(app)/recipes/[id]/cover-actions", () => ({
  setRecipeCover: vi.fn(),
}));

vi.mock("@/app/(app)/recipes/[id]/actions", () => ({
  deleteRecipe: vi.fn(),
}));

const { default: RecipePage } = await import(
  "@/app/(app)/recipes/[id]/page"
);

function recipe(overrides: Partial<RecipeDetail> = {}): RecipeDetail {
  return {
    id: "r1",
    title: "Pollo al horno",
    description: null,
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
    sourceUrl: "https://www.tiktok.com/@chef/video/123",
    sourceKind: "tiktok",
    coverFrame: null,
    coverUrl: null,
    coverCredit: null,
    createdAt: "2026-01-01T00:00:00.000Z",
    macros: null,
    styled: null,
    miseEnPlace: null,
    tips: [],
    ingredients: [
      {
        id: "i1",
        name: "Pollo",
        quantity: 1,
        unit: "kg",
        note: null,
        firstStep: 1,
      },
    ],
    steps: [
      { id: "s1", instruction: "Hornea el pollo.", durationSeconds: 2700, startSeconds: null, temperatures: [] },
    ],
    ...overrides,
  };
}

async function renderPage(value: RecipeDetail, locale: "es" | "en" = "es") {
  mocks.getRecipe.mockResolvedValue(value);

  render(
    <NextIntlClientProvider locale={locale} messages={locale === "en" ? en : es}>
      {await RecipePage({
        params: Promise.resolve({ id: value.id }),
        searchParams: Promise.resolve({}),
      })}
    </NextIntlClientProvider>,
  );
}

describe("RecipePage · origen social", () => {
  beforeEach(() => {
    mocks.getRecipe.mockReset();
  });

  it("muestra el reproductor nativo de TikTok y el enlace externo", async () => {
    await renderPage(recipe());

    const video = screen.getByLabelText("recipe.videoTitle", {
      selector: "video",
    });

    expect(video.getAttribute("src")).toContain(
      "/api/media/stream?url=https%3A%2F%2Fwww.tiktok.com%2F%40chef%2Fvideo%2F123",
    );
    const links = screen.getAllByRole("link", {
      name: "recipe.openSource",
    });

    expect(
      links.some(
        (link) =>
          link.getAttribute("href") ===
          "https://www.tiktok.com/@chef/video/123",
      ),
    ).toBe(true);
  });

  it("no muestra la portada en el detalle y la usa como póster del vídeo", async () => {
    const coverUrl =
      "https://demo.supabase.co/storage/v1/object/public/recipe-covers/u/r.jpg";

    await renderPage(recipe({ coverUrl }));

    expect(screen.queryByAltText("cover.alt")).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: /cover\./ }),
    ).not.toBeInTheDocument();
    expect(
      screen.getByLabelText("recipe.videoTitle", { selector: "video" }),
    ).toHaveAttribute("poster", coverUrl);
  });

  it("muestra la portada en el espacio del vídeo cuando no hay vídeo", async () => {
    const coverUrl =
      "https://demo.supabase.co/storage/v1/object/public/recipe-covers/u/r.jpg";

    await renderPage(
      recipe({
        sourceUrl: null,
        sourceKind: "text",
        coverUrl,
      }),
    );

    expect(screen.getByAltText("recipe.coverAlt")).toBeInTheDocument();
    expect(
      screen.queryByLabelText("recipe.videoTitle", { selector: "video" }),
    ).not.toBeInTheDocument();
  });

  it("no reserva un medio si no hay vídeo ni portada", async () => {
    await renderPage(
      recipe({ sourceUrl: null, sourceKind: "text", coverUrl: null }),
    );

    expect(screen.queryByAltText("recipe.coverAlt")).not.toBeInTheDocument();
    expect(
      screen.queryByLabelText("recipe.videoTitle", { selector: "video" }),
    ).not.toBeInTheDocument();
  });

  it("no pinta un reproductor roto si la URL no permite derivar el embed", async () => {
    await renderPage(
      recipe({
        sourceUrl: "https://vm.tiktok.com/ZMabc123/",
      }),
    );

    expect(
      screen.queryByLabelText("recipe.videoTitle", { selector: "video" }),
    ).not.toBeInTheDocument();

    const links = screen.getAllByRole("link", { name: "recipe.openSource" });

    expect(links).toHaveLength(2);
    for (const link of links) {
      expect(link).toHaveAttribute("href", "https://vm.tiktok.com/ZMabc123/");
    }
  });
});

describe("RecipePage · glosario", () => {
  beforeEach(() => {
    mocks.getRecipe.mockReset();
  });

  it("anota términos en descripción, ingredientes y pasos", async () => {
    await renderPage(
      recipe({
        description: "Prepara el mise en place antes de saltear.",
        ingredients: [
          {
            id: "i1",
            name: "Cebolla en juliana",
            quantity: 1,
            unit: "ud",
            note: null,
            firstStep: 1,
          },
        ],
        steps: [
          {
            id: "s1",
            instruction: "Saltea la cebolla.",
            durationSeconds: null, startSeconds: null,
            temperatures: [],
          },
        ],
      }),
    );

    expect(
      screen.getByRole("button", { name: "mise en place" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "juliana" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Saltea" }),
    ).toBeInTheDocument();
  });

  it("no añade controles cuando la receta no tiene términos", async () => {
    await renderPage(recipe());

    expect(screen.queryByRole("button", { name: "reposar" })).toBeNull();
    expect(screen.getByText("Hornea el pollo.")).toBeInTheDocument();
  });
});

describe("RecipePage · mise en place y temperaturas", () => {
  beforeEach(() => {
    mocks.getRecipe.mockReset();
  });

  it("muestra el mise en place antes de los ingredientes y no lo numera", async () => {
    await renderPage(
      recipe({
        miseEnPlace: ["Pela y corta la cebolla", "Calienta el caldo"],
      }),
    );

    const mise = screen.getByText("Mise en place");
    const ingredients = screen.getByText("recipe.ingredients");

    expect(screen.getByText("Pela y corta la cebolla")).toBeInTheDocument();
    expect(screen.getByText("Calienta el caldo")).toBeInTheDocument();
    expect(
      mise.compareDocumentPosition(ingredients) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });

  it("no deja hueco cuando la receta no tiene mise en place", async () => {
    await renderPage(recipe());

    expect(screen.queryByText("Mise en place")).not.toBeInTheDocument();
  });

  it("muestra temperaturas de la receta y sugeridas con insignia", async () => {
    await renderPage(
      recipe({
        steps: [
          {
            id: "s1",
            instruction: "Fríe el pollo.",
            durationSeconds: 600, startSeconds: null,
            temperatures: [
              { celsius: 180, context: "oil", source: "recipe" },
              { celsius: 75, context: "internal", source: "suggested" },
            ],
          },
        ],
      }),
    );

    expect(screen.getByText(/180 °C/)).toBeInTheDocument();
    expect(screen.getByText(/aceite/)).toBeInTheDocument();
    expect(screen.getByText(/interior/)).toBeInTheDocument();
    expect(screen.getByText("Sugerida")).toBeInTheDocument();
  });

  it("añade Fahrenheit en inglés", async () => {
    await renderPage(
      recipe({
        steps: [
          {
            id: "s1",
            instruction: "Fríe el pollo.",
            durationSeconds: null, startSeconds: null,
            temperatures: [
              { celsius: 180, context: "oil", source: "recipe" },
            ],
          },
        ],
      }),
      "en",
    );

    expect(screen.getByText(/180 °C \/ 356 °F/)).toBeInTheDocument();
  });

  it("no añade fila cuando el paso no tiene temperaturas", async () => {
    await renderPage(recipe());

    expect(screen.queryByText(/°C/)).not.toBeInTheDocument();
  });
});

describe("RecipePage · consejos", () => {
  beforeEach(() => {
    mocks.getRecipe.mockReset();
  });

  it("muestra los consejos bajo los pasos", async () => {
    await renderPage(
      recipe({
        tips: [
          "No cuajes demasiado la tortilla.",
          "Deja reposar cinco minutos.",
        ],
      }),
    );

    expect(
      screen.getByText("No cuajes demasiado la tortilla."),
    ).toBeInTheDocument();
    expect(screen.getByText("recipe.tips")).toBeInTheDocument();

    const steps = screen.getByText("recipe.steps");
    const tips = screen.getByText("recipe.tips");

    expect(
      steps.compareDocumentPosition(tips) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });

  it("no deja hueco cuando no hay consejos", async () => {
    await renderPage(recipe());

    expect(screen.queryByText("recipe.tips")).not.toBeInTheDocument();
  });
});
