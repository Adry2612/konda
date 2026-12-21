import { expect, test } from "@playwright/test";
import { signIn } from "./helpers/auth";
import { seedRecipe } from "./helpers/seed";

test("las vistas principales están traducidas al inglés", async ({ page }) => {
  const email = await signIn(page, "i18n");
  const recipeId = await seedRecipe(email, {
    title: "English recipe",
    prepMinutes: 5,
    cookMinutes: 10,
    difficulty: "easy",
    mealType: "dinner",
    dishType: "quick",
    tags: ["dinner"],
    ingredients: [
      { name: "Tomatoes", normalizedName: "tomato", quantity: 2, unit: null },
    ],
    steps: ["Chop the tomato.", "Serve."],
    stepDurations: [60, null],
  });

  await page.getByRole("button", { name: "en", exact: true }).click();
  await expect(page.getByRole("link", { name: "Pantry" })).toBeVisible();

  await page.goto(`/recipes/${recipeId}`);
  await expect(
    page.getByRole("heading", { name: "English recipe", level: 1 }),
  ).toBeVisible();
  await expect(page.getByText("Ingredients")).toBeVisible();
  await expect(page.getByText("Steps")).toBeVisible();

  await page.getByRole("link", { name: "Start Service Mode" }).click();
  await expect(page.getByText("Step 1 of 2")).toBeVisible();
  await expect(page.getByText("Mise en place")).toBeVisible();

  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: "Your week", level: 1 }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: "English recipe" }),
  ).toBeVisible();

  const body = await page.locator("body").innerText();
  expect(body).not.toMatch(
    /\b(capture|recipe|pantry|settings|home|mealPlanner|filters|recipeBook|nav)\.[a-z]/,
  );
});
