import { expect, test, type Page } from "@playwright/test";
import { signIn, waitForHydration } from "./helpers/auth";
import { seedRecipe } from "./helpers/seed";

const recipes = [
  {
    title: "Ensalada completa",
    prepMinutes: 5,
    cookMinutes: 0,
    difficulty: "easy" as const,
    mealType: "lunch" as const,
    dishType: "quick" as const,
    tags: [],
    ingredients: [
      { name: "Lechuga", normalizedName: "lechuga", quantity: 1, unit: null },
      { name: "Tomates", normalizedName: "tomate", quantity: 2, unit: null },
    ],
    steps: ["Mezcla."],
  },
  {
    title: "Pasta casi lista",
    prepMinutes: 10,
    cookMinutes: 20,
    difficulty: "medium" as const,
    mealType: "dinner" as const,
    dishType: "quick" as const,
    tags: [],
    ingredients: [
      { name: "Pasta", normalizedName: "pasta", quantity: 200, unit: "g" },
      { name: "Tomates", normalizedName: "tomate", quantity: 2, unit: null },
      {
        name: "Albahaca",
        normalizedName: "albahaca",
        quantity: null,
        unit: null,
      },
    ],
    steps: ["Cocina."],
  },
];

async function addIngredient(
  page: Page,
  name: string,
  quantity: string,
): Promise<void> {
  await page.getByLabel("Ingrediente").fill(name);
  await page.getByLabel("Cantidad").fill(quantity);
  await page.getByRole("button", { name: "Añadir a la despensa" }).click();
  await expect(
    page.locator("li", { hasText: name }).first(),
  ).toBeVisible();
}

test("despensa: alta, duplicado, edición, ranking y sustituciones", async ({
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

  const email = await signIn(page, "pantry");
  await seedRecipe(email, recipes[0]);
  await seedRecipe(email, recipes[1]);

  await page.goto("/pantry");
  await waitForHydration(page);

  await expect(page.getByText("La despensa está vacía")).toBeVisible();

  await page.getByLabel("Ingrediente").fill("tom");
  await expect(page.getByRole("listbox")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("listbox")).toHaveCount(0);

  await page.getByLabel("Ingrediente").fill("lech");
  await expect(page.getByRole("option", { name: "Lechuga" })).toBeVisible();
  await page.keyboard.press("Enter");
  await expect(page.getByLabel("Ingrediente")).toHaveValue("Lechuga");
  await page.getByLabel("Cantidad").fill("1");
  await page.getByRole("button", { name: "Añadir a la despensa" }).click();
  await expect(page.locator("li", { hasText: "Lechuga" }).first()).toBeVisible();

  await addIngredient(page, "Tomates", "3");

  await expect(page.getByText("Listas para cocinar")).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Ensalada completa" }),
  ).toBeVisible();
  await expect(page.getByText("Casi listas")).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Pasta casi lista" }),
  ).toBeVisible();

  await page.getByLabel("Ingrediente").fill("tomates");
  await page.getByLabel("Cantidad").fill("5");
  await page.getByRole("button", { name: "Añadir a la despensa" }).click();

  const tomatoRow = page.locator("li", { hasText: "Tomates" });
  await expect(tomatoRow).toHaveCount(1);
  await expect(tomatoRow).toContainText("5");

  await tomatoRow.getByRole("button", { name: "Editar" }).click();
  await tomatoRow.getByLabel("Cantidad").fill("7");
  await tomatoRow.getByRole("button", { name: "Guardar" }).click();
  await expect(tomatoRow).toContainText("7");

  await page
    .locator("li", { hasText: "Lechuga" })
    .getByRole("button", { name: "Quitar" })
    .click();

  await expect(page.getByText("Listas para cocinar")).toHaveCount(0);
  await expect(page.getByText("Albahaca")).toBeVisible();
  await expect(page.getByText("Lechuga", { exact: true })).toBeVisible();

  const pastaCard = page.locator("article", { hasText: "Pasta casi lista" });
  await page.route("**/api/ai/substitutions", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        suggestions: [
          {
            ingredient: "Albahaca",
            substitute: "aceite de oliva",
            reason: "Aporta aroma y grasa vegetal",
          },
        ],
      }),
    });
  });

  await pastaCard
    .getByRole("button", { name: "Sugerir sustituciones" })
    .click();
  await expect(pastaCard.getByText("aceite de oliva")).toBeVisible();
  await expect(pastaCard.getByText("Sugerencia")).toBeVisible();

  await page.unroute("**/api/ai/substitutions");
  await page.route("**/api/ai/substitutions", async (route) => {
    await route.fulfill({
      status: 502,
      contentType: "application/json",
      body: JSON.stringify({ error: "provider_unavailable" }),
    });
  });

  const saladCard = page.locator("article", { hasText: "Ensalada completa" });
  await saladCard
    .getByRole("button", { name: "Sugerir sustituciones" })
    .click();

  await expect(
    saladCard.getByText(/sustituciones no están disponibles/),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Ensalada completa" }),
  ).toBeVisible();
});
