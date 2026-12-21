import { expect, test } from "@playwright/test";
import { signIn, waitForHydration } from "./helpers/auth";
import { seedRecipe } from "./helpers/seed";

test("el recetario vacío explica cómo empezar y la navegación lo marca", async ({
  page,
}) => {
  await page.goto("/login");
  await waitForHydration(page);
  await page.getByRole("button", { name: "Probar sin cuenta" }).click();
  await expect(page).toHaveURL(/\/$/);

  await page.getByRole("link", { name: "Recetario" }).click();

  await expect(page).toHaveURL(/\/recetario$/);
  await expect(
    page.getByRole("heading", { level: 1, name: "Recetario" }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Recetario" }),
  ).toHaveAttribute("aria-current", "page");
  await expect(
    page.getByRole("heading", { name: "Todavía no hay recetas" }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Añadir la primera receta" }),
  ).toHaveAttribute("href", "/recipes/new");
});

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

test("el recetario abre categorías en su ruta y busca recetas", async ({
  page,
}) => {
  const email = await signIn(page, "recipe-book-filters");

  for (const recipe of recipes) {
    await seedRecipe(email, recipe);
  }

  await page.goto("/recetario");
  await waitForHydration(page);

  // Sin selección no se lista ninguna receta.
  await expect(
    page.getByRole("heading", { name: "Elige un tipo de plato" }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: /Guiso de cuchara/ }),
  ).toHaveCount(0);

  // Elegir una categoría abre su ruta y lista solo sus recetas.
  await page.getByRole("button", { name: /Legumbres/ }).click();
  await expect(page).toHaveURL(/\/recetario\/legumes/);
  await expect(
    page.getByRole("heading", { level: 1, name: "Legumbres" }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: /Guiso de cuchara/ }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: /Jamón con tomate/ }),
  ).toHaveCount(0);

  // Volver al selector.
  await page.getByRole("link", { name: "Volver al recetario" }).click();
  await expect(page).toHaveURL(/\/recetario$/);
  await expect(
    page.getByRole("heading", { name: "Elige un tipo de plato" }),
  ).toBeVisible();

  // Buscar por texto devuelve la receta que coincide.
  await page.getByLabel("Buscar", { exact: true }).fill("garbanzo");
  await page.getByLabel("Buscar", { exact: true }).press("Enter");
  await expect(page).toHaveURL(/q=garbanzo/);
  await expect(
    page.getByRole("link", { name: /Guiso de cuchara/ }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: /Jamón con tomate/ }),
  ).toHaveCount(0);
});

test("el recetario filtra por momento del día, tipo de comida y recetas fit", async ({
  page,
}) => {
  const email = await signIn(page, "recipe-book-food-fit");

  await seedRecipe(email, {
    title: "Tarta de queso",
    prepMinutes: 20,
    cookMinutes: 40,
    difficulty: "medium" as const,
    mealType: "dinner" as const,
    dishType: "gourmet" as const,
    foodType: "baking",
    isFit: false,
    category: "desserts" as const,
    tags: [],
    ingredients: [
      { name: "Queso crema", normalizedName: "queso crema", quantity: 200, unit: "g" },
    ],
    steps: ["Hornea la tarta hasta que cuaje."],
  });

  await seedRecipe(email, {
    title: "Ensalada fit",
    prepMinutes: 10,
    cookMinutes: 0,
    difficulty: "easy" as const,
    mealType: "lunch" as const,
    dishType: "quick" as const,
    foodType: "savory",
    isFit: true,
    category: "salads" as const,
    tags: [],
    ingredients: [
      { name: "Lechuga", normalizedName: "lechuga", quantity: 100, unit: "g" },
    ],
    steps: ["Mezcla la lechuga con el aliño."],
  });

  await page.goto("/recetario");
  await waitForHydration(page);

  // Tipo de comida (repostería).
  await page.getByRole("button", { name: "Tipo de comida" }).click();
  await page.getByRole("button", { name: "Repostería" }).click();
  await expect(page).toHaveURL(/food=baking/);
  await expect(
    page.getByRole("link", { name: /Tarta de queso/ }),
  ).toBeVisible();
  await expect(page.getByRole("link", { name: /Ensalada fit/ })).toHaveCount(0);

  // Volver y filtrar por recetas fit.
  await page.getByRole("link", { name: "Volver al recetario" }).click();
  await expect(page).toHaveURL(/\/recetario$/);
  await page.getByRole("button", { name: "Recetas fit" }).click();
  await expect(page).toHaveURL(/fit=1/);
  await expect(
    page.getByRole("link", { name: /Ensalada fit/ }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: /Tarta de queso/ }),
  ).toHaveCount(0);

  // Volver y filtrar por momento del día (cena).
  await page.getByRole("link", { name: "Volver al recetario" }).click();
  await expect(page).toHaveURL(/\/recetario$/);
  await page.getByRole("button", { name: "Momento del día" }).click();
  await page.getByRole("button", { name: "Cena" }).click();
  await expect(page).toHaveURL(/meal=dinner/);
  await expect(
    page.getByRole("link", { name: /Tarta de queso/ }),
  ).toBeVisible();
  await expect(page.getByRole("link", { name: /Ensalada fit/ })).toHaveCount(0);
});
