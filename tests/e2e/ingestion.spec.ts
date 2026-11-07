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

test("extrae, guarda y detecta el duplicado en una segunda captura", async ({
  page,
}) => {
  let extractCalls = 0;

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
    extractCalls += 1;
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ recipes: [recipe], warnings: [] }),
    });
  });

  await signIn(page, "ingest");
  await page.goto("/recipes/new");
  await waitForHydration(page);

  await page.getByLabel("URL del vídeo").fill(URL_FIXTURE);
  await page.getByRole("button", { name: "Extraer receta" }).click();

  await expect(page.getByText("Revisa la receta")).toBeVisible();
  await expect(page.getByText(TITLE)).toBeVisible();
  await expect(page.getByText("Raciones")).toBeVisible();

  const video = page.getByTitle(`Vídeo de ${TITLE}`);
  await expect(video).toBeVisible();
  const videoBox = await video.boundingBox();
  const titleBox = await page
    .getByRole("heading", { level: 1, name: TITLE })
    .boundingBox();

  expect(videoBox?.x).toBeLessThan(200);
  expect(titleBox?.x).toBeGreaterThan(
    (videoBox?.x ?? 0) + (videoBox?.width ?? 0),
  );

  await page.getByRole("button", { name: "Guardar receta" }).click();
  await expect(page).toHaveURL(/\/recipes\/[0-9a-f-]{36}$/);

  await page.goto("/recipes/new");
  await waitForHydration(page);
  await page.getByLabel("URL del vídeo").fill(URL_FIXTURE);
  await page.getByRole("button", { name: "Extraer receta" }).click();

  await expect(
    page.getByText("Ese vídeo ya está en tu biblioteca"),
  ).toBeVisible();
  await expect(page.getByText(TITLE)).toBeVisible();
  expect(extractCalls).toBe(1);
});
