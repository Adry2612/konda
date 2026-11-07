import { expect, test } from "@playwright/test";
import { signIn, waitForHydration } from "./helpers/auth";

const URL_FIXTURE = "https://youtu.be/e2e-fixture";
const TITLE = "Tostada de prueba";

const recipe = {
  title: TITLE,
  description: "Una receta generada para la prueba de extremo a extremo.",
  prepMinutes: 5,
  cookMinutes: 3,
  waitMinutes: null,
  servings: 2,
  servingsEstimated: true,
  difficulty: "easy",
  mealType: "breakfast",
  dishType: "quick",
  category: "breakfast",
  cookingMethod: "pan",
  mainIngredient: "Pan",
  ingredients: [
    { name: "Pan", quantity: 2, unit: "rebanada", note: null, firstStep: 1 },
    { name: "Tomates", quantity: 1, unit: null, note: null, firstStep: 2 },
    { name: "Sal", quantity: null, unit: null, note: "al gusto", firstStep: 2 },
  ],
  steps: [
    { instruction: "Tuesta el pan.", durationSeconds: 120 },
    { instruction: "Ralla el tomate y sirve.", durationSeconds: null },
  ],
  tags: ["desayuno", "rápido"],
  equipment: [],
  macros: {
    kcal: 320,
    protein: 12,
    carbs: 48,
    fat: 8,
    estimated: true,
    basis: "per100g",
    totalGrams: null,
  },
  sourceUrl: URL_FIXTURE,
  sourceKind: "youtube",
};

test("la comanda de captura funciona a 375 y 1280 px", async ({ page }) => {
  test.setTimeout(120_000);
  let calls = 0;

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
    calls += 1;

    if (calls === 2) {
      await route.fulfill({
        status: 422,
        contentType: "application/json",
        body: JSON.stringify({ error: "video_unavailable" }),
      });
      return;
    }

    await new Promise((resolve) => setTimeout(resolve, 800));
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ recipes: [recipe], warnings: [] }),
    });
  });

  await signIn(page, "capture-redesign");

  for (const width of [375, 1280]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/recipes/new");
    await waitForHydration(page);

    await expect(
      page.getByRole("heading", { name: "Nueva receta", level: 1 }),
    ).toBeVisible();
    await expect(page.getByText("Comanda · Captura")).toBeVisible();

    await page.getByLabel("URL del vídeo").fill(URL_FIXTURE);
    await page.getByRole("button", { name: "Desde texto" }).click();
    await expect(page.getByLabel("Receta o transcripción")).toBeVisible();
    await page
      .getByLabel("Receta o transcripción")
      .fill("Texto que debe conservarse");
    await page.getByRole("button", { name: "Desde un vídeo" }).click();
    await expect(page.getByLabel("URL del vídeo")).toHaveValue(URL_FIXTURE);

    const overflow = await page.evaluate(
      () =>
        document.documentElement.scrollWidth >
        document.documentElement.clientWidth,
    );
    expect(overflow, `Desbordamiento a ${width} px`).toBe(false);

    await page.getByRole("button", { name: "Desde texto" }).focus();
    await page.keyboard.press("Tab");
    await expect(page.getByLabel("URL del vídeo")).toBeFocused();

    const focusStyle = await page
      .getByLabel("URL del vídeo")
      .evaluate((node) => {
        const style = getComputedStyle(node);
        return { outline: style.outlineStyle, shadow: style.boxShadow };
      });
    expect(
      focusStyle.outline !== "none" || focusStyle.shadow !== "none",
    ).toBe(true);
  }

  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/recipes/new");
  await waitForHydration(page);
  await page.getByLabel("URL del vídeo").fill(URL_FIXTURE);
  await page.getByRole("button", { name: "Extraer receta" }).click();

  await expect(page.getByText("Preparando tu receta")).toBeVisible();
  const loadingBar = page.getByRole("progressbar");
  await expect(loadingBar).toBeVisible();
  await expect(loadingBar).not.toHaveAttribute("aria-valuenow", "100");

  await expect(page.getByText("Revisa la receta")).toBeVisible();
  await page.getByRole("button", { name: "Guardar receta" }).click();
  await expect(page).toHaveURL(/\/recipes\/[0-9a-f-]{36}$/);

  await page.goto("/recipes/new");
  await waitForHydration(page);
  await page.getByLabel("URL del vídeo").fill(URL_FIXTURE);
  await page.getByRole("button", { name: "Extraer receta" }).click();

  await expect(
    page.getByText("Ese vídeo ya está en tu biblioteca"),
  ).toBeVisible();
  await page.getByRole("button", { name: "Extraer de todos modos" }).click();

  await expect(
    page
      .getByRole("region", { name: "Comanda · Captura" })
      .getByRole("alert"),
  ).toContainText(/privado|disponible/);
  await page.getByRole("button", { name: "Reintentar" }).click();
  await expect(page.getByText("Revisa la receta")).toBeVisible();
  expect(calls).toBe(3);
});
