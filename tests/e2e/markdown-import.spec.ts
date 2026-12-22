import { expect, test } from "@playwright/test";
import { signIn, waitForHydration } from "./helpers/auth";

const COVER =
  "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAusB9Wl2nXQAAAAASUVORK5CYII=";

const markdown = `---
title: Tortilla de patatas
cover: ${COVER}
---
# Tortilla de patatas
Ingredientes: patata, huevo y aceite.
Pasos: cuaja la tortilla.

# Croquetas
Ingredientes: harina, leche y jamón.
Pasos: forma las croquetas y fríelas.`;

const draft = {
  title: "Tortilla de patatas",
  description: null,
  prepMinutes: 5,
  cookMinutes: 15,
  waitMinutes: null,
  servings: 4,
  servingsEstimated: false,
  difficulty: "easy",
  mealType: "lunch",
  dishType: "quick",
  category: "eggs",
  cookingMethod: "pan",
  mainIngredient: "Patata",
  ingredients: [
    { name: "Patata", quantity: 1, unit: "kg", note: null, firstStep: 1 },
  ],
  steps: [
    {
      instruction: "Cuaja la tortilla.",
      durationSeconds: 300,
      temperatures: [],
    },
  ],
  miseEnPlace: null,
  tags: [],
  equipment: ["Sartén"],
  tips: ["No cuajes demasiado la tortilla."],
  macros: {
    kcal: 150,
    protein: 8,
    carbs: 12,
    fat: 9,
    estimated: true,
    basis: "per100g",
    totalGrams: 650,
  },
  sourceUrl: null,
  sourceKind: "text",
  styled: null,
  sourceThumbnailUrl: null,
};

function storeKey(page: import("@playwright/test").Page) {
  return page.addInitScript(() => {
    window.localStorage.setItem(
      "konda.ai",
      JSON.stringify({
        provider: "gemini",
        apiKey: "clave-e2e",
        validatedAt: new Date().toISOString(),
      }),
    );
  });
}

async function uploadMarkdown(
  page: import("@playwright/test").Page,
  content: string,
  name = "recetas.md",
) {
  await page.getByRole("button", { name: "Desde texto" }).click();
  await page.locator('input[type="file"]').setInputFiles({
    name,
    mimeType: "text/markdown",
    buffer: Buffer.from(content),
  });
}

test("importa varias recetas y revisa una después", async ({ page }) => {
  test.setTimeout(120_000);
  await storeKey(page);

  await page.route("**/api/ai/extract", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ recipes: [draft], warnings: [] }),
    });
  });

  await signIn(page, "markdown-import");
  await page.goto("/recipes/new");
  await waitForHydration(page);

  await uploadMarkdown(page, markdown);

  await expect(
    page.getByRole("button", { name: "Guardar receta" }),
  ).toBeVisible();
  await expect(page.getByText("Tortilla de patatas")).toBeVisible();
  await expect(
    page.getByText("No cuajes demasiado la tortilla."),
  ).toBeVisible();
  await expect(
    page.getByAltText("Portada de Tortilla de patatas"),
  ).toBeVisible();

  await page.getByRole("button", { name: "Guardar receta" }).click();
  await expect(page).toHaveURL(/\/recipes\/[0-9a-f-]{36}$/);
  await expect(page.getByText("Consejos")).toBeVisible();
  await expect(
    page.getByText("No cuajes demasiado la tortilla."),
  ).toBeVisible();
  await expect(
    page.getByAltText("Portada de Tortilla de patatas"),
  ).toBeVisible();

  await page.goto("/recetario");
  await waitForHydration(page);
  await expect(
    page.getByRole("link", { name: /1 pendiente/ }),
  ).toBeVisible();

  await page.goto("/recipes/pending");
  await waitForHydration(page);
  await expect(page.getByText("Croquetas")).toBeVisible();
  await expect(page.getByText("Tortilla de patatas")).not.toBeVisible();
});

test("importa sin clave y permite revisar más tarde", async ({ page }) => {
  test.setTimeout(120_000);
  await signIn(page, "markdown-no-key");
  await page.goto("/recipes/new");
  await waitForHydration(page);

  await expect(page.getByText("Falta tu clave de IA")).toBeVisible();
  await page.locator('input[type="file"]').setInputFiles({
    name: "recetas.md",
    mimeType: "text/markdown",
    buffer: Buffer.from(markdown),
  });
  await expect(
    page.getByText("2 recetas nuevas · 0 ya estaban importadas"),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: /Ver recetas pendientes/ }),
  ).toHaveCount(0);

  await page.goto("/recetario");
  await waitForHydration(page);
  await page.getByRole("link", { name: /2 pendientes/ }).click();
  await page.getByRole("link", { name: "Tortilla de patatas" }).click();

  await expect(page.getByText("Falta tu clave de IA")).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Configurar la clave" }),
  ).toHaveAttribute("href", "/settings");

  await page.goto("/recipes/pending");
  await waitForHydration(page);
  await expect(page.getByText("Tortilla de patatas")).toBeVisible();
});
