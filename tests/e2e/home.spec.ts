import { expect, test } from "@playwright/test";
import { signIn, waitForHydration } from "./helpers/auth";
import { countRows, seedRecipe } from "./helpers/seed";

const recipes = [
  {
    title: "Jamón con tomate",
    prepMinutes: 5,
    cookMinutes: 5,
    difficulty: "easy" as const,
    mealType: "breakfast" as const,
    dishType: "quick" as const,
    category: "breakfast" as const,
    tags: ["desayuno"],
    ingredients: [
      { name: "Jamón", normalizedName: "jamon", quantity: 50, unit: "g" },
      { name: "Tomates", normalizedName: "tomate", quantity: 2, unit: null },
    ],
    steps: ["Sirve el jamón con el tomate rallado."],
  },
  {
    title: "Guiso de cuchara",
    prepMinutes: 20,
    cookMinutes: 60,
    difficulty: "hard" as const,
    mealType: "dinner" as const,
    dishType: "spoon" as const,
    category: "legumes" as const,
    tags: ["cena"],
    ingredients: [
      { name: "Garbanzos", normalizedName: "garbanzo", quantity: 200, unit: "g" },
    ],
    steps: ["Cocina a fuego lento durante una hora."],
  },
  {
    title: "Tortilla rápida",
    prepMinutes: 5,
    cookMinutes: 10,
    difficulty: "easy" as const,
    mealType: "dinner" as const,
    dishType: "quick" as const,
    category: "eggs" as const,
    tags: ["cena"],
    ingredients: [
      { name: "Huevos", normalizedName: "huevo", quantity: 3, unit: null },
    ],
    steps: ["Bate y cuaja los huevos."],
  },
];

test("Inicio: vacío, últimas recetas, detalle y borrado en cascada", async ({
  page,
}) => {
  const email = await signIn(page, "home");

  await page.goto("/");
  await waitForHydration(page);
  await expect(page.getByText("Hoy no hay nada planificado")).toBeVisible();
  await expect(page.getByText("Todavía no hay recetas")).toBeVisible();

  let deletedId = "";

  for (const recipe of recipes) {
    const id = await seedRecipe(email, recipe);
    if (recipe.title === "Jamón con tomate") deletedId = id;
  }

  await page.goto("/");
  await waitForHydration(page);
  await expect(page.getByText("Últimas recetas")).toBeVisible();
  await expect(
    page.getByRole("link", { name: /Jamón con tomate/ }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: /Guiso de cuchara/ }),
  ).toBeVisible();

  await page.getByRole("link", { name: /Jamón con tomate/ }).click();
  await expect(
    page.getByRole("heading", { name: "Jamón con tomate", level: 1 }),
  ).toBeVisible();
  await expect(page.getByText("Ingredientes")).toBeVisible();

  await page.getByRole("button", { name: "Eliminar receta" }).click();
  await page.getByRole("button", { name: "Sí, eliminar" }).click();

  await expect(page).toHaveURL(/\/$/);
  await expect(
    page.getByRole("link", { name: /Jamón con tomate/ }),
  ).toHaveCount(0);

  expect(
    await countRows(email, "recipe_ingredients", "recipe_id", deletedId),
  ).toBe(0);
  expect(await countRows(email, "recipe_steps", "recipe_id", deletedId)).toBe(
    0,
  );
});

test("Inicio planifica hoy y navega entre semanas", async ({ page }) => {
  const email = await signIn(page, "home-plan");

  await seedRecipe(email, {
    title: "Tortilla planificada",
    prepMinutes: 5,
    cookMinutes: 15,
    difficulty: "easy",
    mealType: "lunch",
    dishType: "quick",
    category: "eggs",
    tags: ["comida"],
    ingredients: [
      { name: "Huevos", normalizedName: "huevo", quantity: 3, unit: null },
    ],
    steps: ["Cuaja la tortilla."],
  });

  await page.goto("/");
  await waitForHydration(page);

  const todayColumn = page
    .locator('section[aria-labelledby^="day-"]')
    .filter({ hasText: "Hoy" });

  await expect(todayColumn).toBeVisible();
  await todayColumn
    .getByRole("button", { name: /Añadir receta a Almuerzo/ })
    .click();

  const picker = page.getByRole("dialog");
  await picker.getByLabel("Buscar", { exact: true }).fill("planificada");
  await picker.getByRole("button", { name: "Buscar" }).click();
  await picker.getByRole("button", { name: /Tortilla planificada/ }).click();

  await expect(
    page
      .locator('section[aria-labelledby="today-title"]')
      .getByRole("link", { name: /Tortilla planificada/ }),
  ).toBeVisible();
  await expect(
    todayColumn.getByRole("link", { name: /Tortilla planificada/ }),
  ).toBeVisible();

  await page.getByRole("link", { name: "Semana siguiente" }).click();
  await expect(page).toHaveURL(/\?week=\d{4}-\d{2}-\d{2}/);
  await expect(
    page
      .locator('section[aria-labelledby^="day-"]')
      .getByRole("link", { name: /Tortilla planificada/ }),
  ).toHaveCount(0);

  await page.getByRole("link", { name: "Semana actual" }).click();
  await expect(
    page
      .locator('section[aria-labelledby^="day-"]')
      .getByRole("link", { name: /Tortilla planificada/ }),
  ).toBeVisible();

  await todayColumn
    .getByRole("button", { name: /Quitar Tortilla planificada/ })
    .click();

  await expect(page.getByText("Hoy no hay nada planificado")).toBeVisible();
});
