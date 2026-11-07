import { expect, test } from "@playwright/test";
import { signIn } from "./helpers/auth";
import { seedRecipe } from "./helpers/seed";
import { recommendPairing } from "../../lib/pairings/engine";
import type {
  DishProfile,
  PairingRecipeCandidate,
} from "../../lib/pairings/schema";

const friedFish: DishProfile = {
  weight: 2,
  fat: 4,
  acidity: 3,
  sweetness: 0,
  spice: 0,
  umami: 2,
  smoke: 0,
  salt: 3,
  sauce: false,
  protein: "fish",
  course: "main",
  temperature: "hot",
  cuisine: "mediterranean",
};

test("genera y explora las recomendaciones sin ocultar la receta", async ({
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

  const accessToken = await signIn(page, "pairings");

  const saladId = await seedRecipe(accessToken, {
    title: "Ensalada verde",
    prepMinutes: 10,
    cookMinutes: 0,
    difficulty: "easy",
    mealType: "lunch",
    dishType: "quick",
    tags: ["vegetarian"],
    cookingMethod: "raw",
    mainIngredient: "Lechuga",
    ingredients: [
      { name: "Lechuga", normalizedName: "lechuga", quantity: 1, unit: null },
    ],
    steps: ["Lava y aliña la lechuga."],
  });

  const dessertId = await seedRecipe(accessToken, {
    title: "Tarta de chocolate",
    prepMinutes: 20,
    cookMinutes: 30,
    difficulty: "medium",
    mealType: "snack",
    dishType: "gourmet",
    tags: ["sweet"],
    cookingMethod: "oven",
    mainIngredient: "Chocolate",
    ingredients: [
      {
        name: "Chocolate",
        normalizedName: "chocolate",
        quantity: 200,
        unit: "g",
      },
    ],
    steps: ["Hornea la tarta."],
  });

  const id = await seedRecipe(accessToken, {
    title: "Pescado frito",
    prepMinutes: 10,
    cookMinutes: 10,
    difficulty: "easy",
    mealType: "dinner",
    dishType: "quick",
    tags: ["quick"],
    cookingMethod: "fry",
    mainIngredient: "Pescado",
    sourceUrl: "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
    sourceKind: "youtube",
    ingredients: [
      {
        name: "Pescado",
        normalizedName: "pescado",
        quantity: 2,
        unit: "filetes",
      },
    ],
    steps: ["Fríe el pescado.", "Sirve con limón."],
  });

  const candidates: PairingRecipeCandidate[] = [
    {
      id: saladId,
      title: "Ensalada verde",
      category: "salads",
      mealType: "lunch",
      dishType: "quick",
      mainIngredient: "Lechuga",
      cookingMethod: "raw",
      tags: ["vegetarian"],
      prepMinutes: 10,
      cookMinutes: 0,
    },
    {
      id: dessertId,
      title: "Tarta de chocolate",
      category: "desserts",
      mealType: "snack",
      dishType: "gourmet",
      mainIngredient: "Chocolate",
      cookingMethod: "oven",
      tags: ["sweet"],
      prepMinutes: 20,
      cookMinutes: 30,
    },
  ];

  let calls = 0;
  await page.route("**/api/ai/pairings", async (route) => {
    calls += 1;
    const body = route.request().postDataJSON() as { locale: "es" | "en" };
    const recommendations = recommendPairing(friedFish, {
      locale: body.locale,
      recipes: candidates,
      excludeRecipeId: id,
    });

    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        pairing: {
          profile: recommendations.profile,
          profileVersion: recommendations.profileVersion,
          recommendations,
          catalogVersion: recommendations.catalogVersion,
          locale: body.locale,
          generatedAt: "2026-11-06T10:00:00.000Z",
        },
      }),
    });
  });

  await page.goto(`/recipes/${id}`);

  await expect(
    page.getByRole("heading", { name: "Para acompañar" }),
  ).toBeVisible();
  await expect(page.getByText("Consumo responsable")).toBeVisible();
  await expect(page.getByText("Cava brut nature").first()).toBeVisible();
  await expect(page.getByText("Cerveza sin alcohol")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Refresco" })).toBeVisible();
  const bottleImage = page.getByRole("img", {
    name: "Jaume Serra Cava Brut Nature",
  });
  await expect(bottleImage).toBeVisible();
  await expect
    .poll(() =>
      bottleImage.evaluate(
        (node) => (node as HTMLImageElement).naturalWidth,
      ),
    )
    .toBeGreaterThan(0);
  await expect(
    page.getByRole("heading", { name: "Pescado frito", level: 1 }),
  ).toBeVisible();

  await expect(
    page.getByRole("button", { name: "25–50 €" }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Más de 100 €" }),
  ).toBeVisible();

  await page.getByRole("button", { name: "25–50 €" }).click();
  await expect(
    page.getByRole("button", { name: "25–50 €" }),
  ).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByText("Recaredo Terrers")).toBeVisible();

  await page.getByRole("button", { name: "Todos" }).click();
  await page.getByLabel("Tienda").selectOption("mercadona");
  await expect(
    page.locator("span").filter({ hasText: /^Mercadona$/ }).first(),
  ).toBeVisible();

  await page.getByRole("button", { name: "Ocultar alcohol" }).click();
  await expect(page.getByText("Sin alcohol").first()).toBeVisible();
  await expect(page.getByText("Consumo responsable")).toHaveCount(0);

  await page.getByRole("button", { name: "Acompañamientos" }).click();
  await expect(page.getByText("Ensalada verde")).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Abrir receta" }),
  ).toHaveAttribute("href", `/recipes/${saladId}`);

  await page.getByRole("button", { name: "Postres" }).click();
  await expect(page.getByText("Tarta de chocolate")).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Abrir receta" }),
  ).toHaveAttribute("href", `/recipes/${dessertId}`);

  await page.getByRole("button", { name: "Bebidas" }).click();
  await page.getByRole("button", { name: "Regenerar" }).click();
  await expect.poll(() => calls).toBe(2);

  await page.getByRole("button", { name: "en", exact: true }).click();
  await expect(page.getByRole("heading", { name: "To pair with" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Drinks" })).toBeVisible();
  await expect(page.getByText("Up to €5").first()).toBeVisible();
  await expect(page.getByText(/cuts through the fat/).first()).toBeVisible();
  await expect(page.getByText("Cabré & Sabaté").first()).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Pescado frito", level: 1 }),
  ).toBeVisible();
  await expect.poll(() => calls).toBe(3);

  await page.setViewportSize({ width: 1366, height: 1000 });
  await page.waitForTimeout(400);

  const overflowingBadges = await page.evaluate(() => {
    const section = document.querySelector(
      'section[aria-labelledby="pairing-title"]',
    );

    if (!section) {
      return ["No se encontró el bloque de maridaje"];
    }

    const results: string[] = [];

    for (const card of section.querySelectorAll("li")) {
      const cardRect = card.getBoundingClientRect();

      for (const badge of card.querySelectorAll("span")) {
        if (!badge.className.includes("rounded-full")) {
          continue;
        }

        const rect = badge.getBoundingClientRect();

        if (
          rect.right > cardRect.right + 1 ||
          rect.left < cardRect.left - 1
        ) {
          results.push(
            `${badge.textContent}: ${Math.round(rect.left)}-${Math.round(rect.right)} fuera de ${Math.round(cardRect.left)}-${Math.round(cardRect.right)}`,
          );
        }
      }
    }

    return results;
  });

  expect(overflowingBadges).toEqual([]);
});
