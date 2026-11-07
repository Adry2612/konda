import { expect, test } from "@playwright/test";
import { signIn } from "./helpers/auth";
import { seedRecipe } from "./helpers/seed";

const recipe = {
  title: "Ramen de servicio",
  prepMinutes: 5,
  cookMinutes: 5,
  difficulty: "easy" as const,
  mealType: "dinner" as const,
  dishType: "spoon" as const,
  tags: ["cena"],
  ingredients: [
    { name: "Miso", normalizedName: "miso", quantity: 2, unit: "cucharadas" },
  ],
  steps: ["Calienta el caldo.", "Sirve."],
  stepDurations: [120, null],
};

test("Service Mode: paso a paso, temporizador, recarga y salida", async ({
  page,
}) => {
  const email = await signIn(page, "cook");
  const recipeId = await seedRecipe(email, recipe);

  await page.goto(`/recipes/${recipeId}`);
  await page.getByRole("link", { name: "Iniciar Service Mode" }).click();

  await expect(page).toHaveURL(new RegExp(`/recipes/${recipeId}/cook$`));
  await expect(page.getByRole("link", { name: "Biblioteca" })).toHaveCount(0);
  await expect(page.getByText("Paso 1 de 2")).toBeVisible();

  await page.getByRole("checkbox", { name: /Miso/ }).check();
  await page.getByRole("button", { name: "Iniciar", exact: true }).click();

  await page.waitForTimeout(1500);

  const timer = page.getByText(/01:5\d/);
  await expect(timer).toBeVisible();

  await page.getByRole("button", { name: "Siguiente" }).click();
  await expect(page.getByText("Paso 2 de 2")).toBeVisible();
  await expect(page.getByText("Sirve.")).toBeVisible();

  await page.reload();

  await expect(page.getByText("Paso 2 de 2")).toBeVisible();
  await expect(page.getByRole("checkbox", { name: /Miso/ })).toBeChecked();

  await page.getByRole("button", { name: "Anterior" }).click();
  await expect(page.getByText(/01:5\d/)).toBeVisible();

  await page.goBack();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.getByRole("button", { name: "Seguir cocinando" }).click();

  await page.getByRole("button", { name: "Siguiente" }).click();
  await page.getByRole("button", { name: "Salir", exact: true }).click();
  await page.getByRole("button", { name: "Conservar y salir" }).click();

  await expect(page).toHaveURL(new RegExp(`/recipes/${recipeId}$`));

  await page.goto(`/recipes/${recipeId}/cook`);
  await expect(page.getByText("Paso 2 de 2")).toBeVisible();

  await page.getByRole("button", { name: "Salir", exact: true }).click();
  await page.getByRole("button", { name: "Descartar sesión" }).click();

  await page.goto(`/recipes/${recipeId}/cook`);
  await expect(page.getByText("Paso 1 de 2")).toBeVisible();
  await expect(page.getByText("02:00")).toBeVisible();
});

test("Service Mode bloquea una receta sin pasos", async ({ page }) => {
  const email = await signIn(page, "cook-empty");
  const recipeId = await seedRecipe(email, {
    ...recipe,
    title: "Receta sin pasos",
    steps: [],
    stepDurations: [],
  });

  await page.goto(`/recipes/${recipeId}/cook`);

  await expect(page.getByText("Esta receta no tiene pasos")).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Iniciar", exact: true }),
  ).toHaveCount(0);
});
