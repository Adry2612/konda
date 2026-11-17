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

test("biblioteca: vacío, búsqueda, filtros, detalle y borrado en cascada", async ({
  page,
}) => {
  const email = await signIn(page, "library");

  await page.goto("/");
  await waitForHydration(page);
  await expect(page.getByText("Todavía no hay recetas")).toBeVisible();

  let deletedId = "";

  for (const recipe of recipes) {
    const id = await seedRecipe(email, recipe);
    if (recipe.title === "Jamón con tomate") deletedId = id;
  }

  await page.goto("/");
  await expect(page.getByRole("link", { name: /Jamón con tomate/ })).toBeVisible();
  await expect(page.getByRole("link", { name: /Guiso de cuchara/ })).toBeVisible();
  await expect(page.locator('main section[id^="category-"]')).toHaveCount(0);

  await page.getByRole("button", { name: /^Filtrar/ }).click();
  await page.getByRole("button", { name: /Legumbres/ }).click();
  await page.getByRole("button", { name: "Aplicar filtros" }).click();

  await expect(page).toHaveURL(/category=legumes/);
  await expect(page.getByRole("link", { name: /Guiso de cuchara/ })).toBeVisible();
  await expect(page.getByRole("link", { name: /Jamón con tomate/ })).toHaveCount(0);

  await page.getByRole("button", { name: /^Filtrar/ }).click();
  await page.getByRole("button", { name: "Limpiar filtros" }).click();
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByRole("link", { name: /Jamón con tomate/ })).toBeVisible();

  await page.getByRole("button", { name: /^Filtrar/ }).click();
  await page.getByLabel("Buscar", { exact: true }).fill("jamon");
  await page.getByRole("button", { name: "Aplicar filtros" }).click();

  await expect(page).toHaveURL(/q=jamon/);
  await expect(page.getByRole("link", { name: /Jamón con tomate/ })).toBeVisible();
  await expect(page.getByRole("link", { name: /Guiso de cuchara/ })).toHaveCount(0);

  await page.getByRole("button", { name: /^Filtrar/ }).click();
  await page.getByRole("button", { name: "Limpiar filtros" }).click();
  await expect(page).toHaveURL(/\/$/);

  await page.getByRole("button", { name: /^Filtrar/ }).click();
  await page.getByLabel("Tipo de comida").selectOption("breakfast");
  await page.getByRole("button", { name: "Aplicar filtros" }).click();
  await expect(page).toHaveURL(/meal=breakfast/);
  await expect(page.getByRole("link", { name: /Jamón con tomate/ })).toBeVisible();
  await expect(page.getByRole("link", { name: /Guiso de cuchara/ })).toHaveCount(0);

  await page.getByRole("button", { name: /^Filtrar/ }).click();
  await page.getByRole("button", { name: "Limpiar filtros" }).click();
  await expect(page).toHaveURL(/\/$/);

  await page.getByRole("button", { name: /^Filtrar/ }).click();
  await page.getByLabel("Tiempo máximo").selectOption("15");
  await page.getByRole("button", { name: "Aplicar filtros" }).click();
  await expect(page).toHaveURL(/max=15/);
  await expect(page.getByRole("link", { name: /Jamón con tomate/ })).toBeVisible();
  await expect(page.getByRole("link", { name: /Tortilla rápida/ })).toBeVisible();
  await expect(page.getByRole("link", { name: /Guiso de cuchara/ })).toHaveCount(0);

  await page.getByRole("button", { name: /^Filtrar/ }).click();
  await page.getByRole("button", { name: "Limpiar filtros" }).click();
  await expect(page).toHaveURL(/\/$/);

  await page.getByRole("button", { name: /^Filtrar/ }).click();
  await page.getByLabel("Buscar", { exact: true }).fill("garbanzos");
  await page.getByRole("button", { name: "Aplicar filtros" }).click();
  await expect(page.getByRole("link", { name: /Guiso de cuchara/ })).toBeVisible();
  await expect(page.getByRole("link", { name: /Jamón con tomate/ })).toHaveCount(0);

  await page.getByRole("button", { name: /^Filtrar/ }).click();
  await page.getByRole("button", { name: "Limpiar filtros" }).click();
  await expect(page).toHaveURL(/\/$/);
  await page.getByRole("link", { name: /Jamón con tomate/ }).click();

  await expect(
    page.getByRole("heading", { name: "Jamón con tomate", level: 1 }),
  ).toBeVisible();
  await expect(page.getByText("Ingredientes")).toBeVisible();

  await page.getByRole("button", { name: "Eliminar receta" }).click();
  await page.getByRole("button", { name: "Sí, eliminar" }).click();

  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByRole("link", { name: /Jamón con tomate/ })).toHaveCount(0);

  expect(
    await countRows(email, "recipe_ingredients", "recipe_id", deletedId),
  ).toBe(0);
  expect(await countRows(email, "recipe_steps", "recipe_id", deletedId)).toBe(
    0,
  );
});
