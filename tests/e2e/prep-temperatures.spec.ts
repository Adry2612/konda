import { expect, test } from "@playwright/test";
import { signIn, waitForHydration } from "./helpers/auth";

const SOURCE = "https://youtu.be/e2e-prep";
const TITLE = "Pollo con mise";

const recipe = {
  title: TITLE,
  description: null,
  prepMinutes: 10,
  cookMinutes: 20,
  waitMinutes: null,
  servings: 2,
  servingsEstimated: false,
  difficulty: "easy",
  mealType: "dinner",
  dishType: "quick",
  category: "meat",
  cookingMethod: "pan",
  mainIngredient: "Pollo",
  miseEnPlace: ["Pela y corta la cebolla", "Calienta el caldo"],
  ingredients: [
    { name: "Pollo", quantity: 1, unit: "kg", note: null, firstStep: 1 },
    { name: "Cebolla", quantity: 1, unit: "unidad", note: null, firstStep: 1 },
  ],
  steps: [
    {
      instruction: "Fríe el pollo con la cebolla.",
      durationSeconds: 600,
      temperatures: [
        { celsius: 180, context: "oil", source: "recipe" },
        { celsius: 75, context: "internal", source: "suggested" },
      ],
    },
    {
      instruction: "Sirve.",
      durationSeconds: null,
      temperatures: [],
    },
  ],
  tags: [],
  equipment: [],
  macros: {
    kcal: 210,
    protein: 25,
    carbs: 4,
    fat: 11,
    estimated: true,
    basis: "per100g",
    totalGrams: 900,
  },
  sourceUrl: SOURCE,
  sourceKind: "youtube",
};

test("mise y temperaturas en revisión, detalle y Service Mode, con °F en inglés", async ({
  page,
}) => {
  await page.addInitScript(() => {
    window.localStorage.setItem(
      "konda.ai",
      JSON.stringify({
        provider: "gemini",
        apiKey: "clave-e2e",
        validatedAt: new Date().toISOString(),
      }),
    );
  });

  await page.route("**/api/ai/extract", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ recipes: [recipe], warnings: [] }),
    });
  });

  await signIn(page, "prep");
  await page.goto("/recipes/new");
  await waitForHydration(page);

  await page.getByLabel("URL del vídeo").fill(SOURCE);
  await page.getByRole("button", { name: "Extraer receta" }).click();

  await expect(page.getByText("Revisa la receta")).toBeVisible();
  await expect(page.getByText("Mise en place")).toBeVisible();
  await expect(page.getByText("Pela y corta la cebolla")).toBeVisible();
  await expect(page.getByText("Calienta el caldo")).toBeVisible();
  await expect(page.getByText(/180 °C/)).toBeVisible();
  await expect(page.getByText("Sugerida")).toBeVisible();

  await page.getByRole("button", { name: "Guardar receta" }).click();
  await expect(page).toHaveURL(/\/recipes\/[0-9a-f-]{36}$/);
  await waitForHydration(page);

  const mise = page.getByText("Mise en place").first();
  const ingredients = page.getByRole("heading", { name: "Ingredientes" });
  const miseBox = await mise.boundingBox();
  const ingredientsBox = await ingredients.boundingBox();

  expect(miseBox?.y).toBeLessThan(ingredientsBox?.y ?? 0);
  await expect(page.getByText("Pela y corta la cebolla")).toBeVisible();
  await expect(page.getByText(/180 °C/)).toBeVisible();
  await expect(page.getByText("Sugerida")).toBeVisible();

  await page.getByRole("button", { name: "en", exact: true }).click();
  await expect(page.getByText("Ingredients")).toBeVisible();
  await expect(page.getByText(/180 °C \/ 356 °F/)).toBeVisible();
  await expect(page.getByText("Suggested")).toBeVisible();

  await page.getByRole("link", { name: "Start Service Mode" }).click();
  await expect(page.getByText("Step 1 of 2")).toBeVisible();
  await expect(page.getByText(/180 °C \/ 356 °F/)).toBeVisible();
  await expect(page.getByText("Suggested")).toBeVisible();
  await expect(page.getByText("10:00")).toBeVisible();

  await page.getByRole("button", { name: "Next" }).click();
  await expect(page.getByText("Step 2 of 2")).toBeVisible();
  await expect(page.getByText("Sirve.")).toBeVisible();
  await expect(page.getByText(/180 °C/)).toHaveCount(0);

  await page.getByRole("button", { name: "Previous" }).click();
  await expect(page.getByText("Step 1 of 2")).toBeVisible();
  await expect(page.getByText("10:00")).toBeVisible();
});
