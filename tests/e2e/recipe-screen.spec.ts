import { expect, test } from "@playwright/test";
import { signIn, waitForHydration } from "./helpers/auth";
import { seedRecipe } from "./helpers/seed";

test.use({ viewport: { width: 1440, height: 900 } });

const ingredients = Array.from({ length: 10 }, (_, index) => ({
  name: `Ingrediente ${index + 1}`,
  normalizedName: `ingrediente-${index + 1}`,
  quantity: 100,
  unit: "g",
}));

const steps = Array.from(
  { length: 10 },
  (_, index) => `Paso ${index + 1} de la receta con suficiente texto para hacer scroll.`,
);

test("la receta coloca el vídeo grande a la izquierda y ordena ingredientes, pasos y macros", async ({
  page,
}) => {
  const email = await signIn(page, "recipe-screen");
  const id = await seedRecipe(email, {
    title: "Costillas al horno",
    prepMinutes: 20,
    cookMinutes: 90,
    servings: 4,
    servingsEstimated: false,
    difficulty: "medium",
    mealType: "dinner",
    dishType: "spoon",
    tags: ["quick"],
    sourceUrl: "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
    sourceKind: "youtube",
    cookingMethod: "oven",
    mainIngredient: "Costillas",
    macros: {
      kcal: 250,
      protein: 24,
      carbs: 8,
      fat: 14,
      estimated: true,
      basis: "per100g",
      totalGrams: 1200,
    },
    ingredients,
    steps,
  });

  await page.goto(`/recipes/${id}`);
  await waitForHydration(page);

  const video = page.getByTitle(/Vídeo de Costillas/);
  await expect(video).toBeVisible();
  await expect(page.getByText("Rápida")).toBeVisible();
  await expect(page.getByText("Raciones")).toBeVisible();

  const before = await video.boundingBox();

  await page.evaluate(() => window.scrollTo(0, 600));
  await page.waitForTimeout(400);

  const after = await video.boundingBox();
  const viewport = page.viewportSize();

  expect(after?.width).toBeGreaterThan(500);
  expect(after?.x).toBeLessThan(200);
  expect(Math.abs((after?.y ?? 0) - (before?.y ?? 0))).toBeLessThan(2);

  const contentLeft = await page
    .getByRole("heading", { name: "Ingredientes" })
    .boundingBox();
  expect(contentLeft?.x).toBeLessThan(700);

  const center = (after?.y ?? 0) + (after?.height ?? 0) / 2;
  expect(Math.abs(center - ((viewport?.height ?? 0) + 64) / 2)).toBeLessThan(4);

  const headings = await page.locator("main h2").allTextContents();
  const ingredientsAt = headings.indexOf("Ingredientes");
  const stepsAt = headings.indexOf("Pasos");
  const macrosAt = headings.indexOf("Información nutricional");

  expect(ingredientsAt).toBeGreaterThanOrEqual(0);
  expect(stepsAt).toBeGreaterThan(ingredientsAt);
  expect(macrosAt).toBeGreaterThan(stepsAt);

  await page.evaluate(() => window.scrollTo(0, 0));
  await page.getByRole("button", { name: "Añadir una ración" }).click();

  await expect(
    page.getByRole("link", { name: "Iniciar Service Mode" }),
  ).toHaveAttribute("href", `/recipes/${id}/cook?servings=5`);

  await page.getByRole("link", { name: "Iniciar Service Mode" }).click();

  await expect(page.getByText("5 raciones · cantidades ajustadas")).toBeVisible();
  await expect(page.getByText("130 g").first()).toBeVisible();
});
