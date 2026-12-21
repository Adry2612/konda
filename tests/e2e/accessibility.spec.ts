import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { signIn, waitForHydration } from "./helpers/auth";
import { seedRecipe } from "./helpers/seed";
import { recommendPairing } from "../../lib/pairings/engine";
import type { DishProfile } from "../../lib/pairings/schema";

async function horizontalOverflow(page: Page): Promise<boolean> {
  return page.evaluate(
    () =>
      document.documentElement.scrollWidth >
      document.documentElement.clientWidth,
  );
}

async function seriousViolations(page: Page, exclude: string[] = []) {
  let builder = new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa"]);

  for (const selector of exclude) {
    builder = builder.exclude(selector);
  }

  const results = await builder.analyze();

  return results.violations
    .filter(
      (violation) =>
        violation.impact === "serious" || violation.impact === "critical",
    )
    .map((violation) => ({
      id: violation.id,
      impact: violation.impact,
      nodes: violation.nodes.map((node) => node.target),
    }));
}

test("el acceso no tiene violaciones graves de accesibilidad", async ({
  page,
}) => {
  await page.goto("/login");
  await waitForHydration(page);

  expect(await seriousViolations(page)).toEqual([]);
});

test("el mise en place y las temperaturas no introducen violaciones graves", async ({
  page,
}) => {
  const email = await signIn(page, "a11y-prep");
  const recipeId = await seedRecipe(email, {
    title: "Receta con mise y temperaturas",
    prepMinutes: 5,
    cookMinutes: 10,
    difficulty: "easy",
    mealType: "dinner",
    dishType: "quick",
    tags: ["cena"],
    ingredients: [
      { name: "Pollo", normalizedName: "pollo", quantity: 1, unit: "kg" },
    ],
    steps: ["Fríe el pollo.", "Sirve."],
    stepDurations: [60, null],
    miseEnPlace: ["Pela la cebolla", "Calienta el aceite"],
    stepTemperatures: [
      [
        { celsius: 180, context: "oil", source: "recipe" },
        { celsius: 75, context: "internal", source: "suggested" },
      ],
      [],
    ],
  });

  for (const path of [`/recipes/${recipeId}`, `/recipes/${recipeId}/cook`]) {
    await page.goto(path);
    await waitForHydration(page);

    expect(await seriousViolations(page), `Violaciones en ${path}`).toEqual([]);
  }
});

test("las vistas principales no tienen violaciones graves", async ({ page }) => {
  const email = await signIn(page, "a11y");
  const recipeId = await seedRecipe(email, {
    title: "Receta accesible",
    prepMinutes: 5,
    cookMinutes: 10,
    difficulty: "easy",
    mealType: "dinner",
    dishType: "quick",
    tags: ["cena"],
    ingredients: [
      { name: "Tomates", normalizedName: "tomate", quantity: 2, unit: null },
    ],
    steps: ["Corta el tomate.", "Sirve."],
    stepDurations: [60, null],
  });

  for (const path of [
    "/",
    `/recipes/${recipeId}`,
    "/pantry",
    `/recipes/${recipeId}/cook`,
  ]) {
    await page.goto(path);
    await waitForHydration(page);

    const violations = await seriousViolations(page);

    expect(violations, `Violaciones en ${path}`).toEqual([]);
  }
});


test("el glosario y la revisión con términos no tienen violaciones graves", async ({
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
  await signIn(page, "a11y-glossary");

  await page.goto("/glossary");
  await waitForHydration(page);
  expect(await seriousViolations(page), "Violaciones en /glossary").toEqual(
    [],
  );

  const videoTrigger = page
    .getByRole("button", { name: /Reproducir ejemplo/ })
    .first();
  await videoTrigger.scrollIntoViewIfNeeded();
  await videoTrigger.click();
  await expect(page.getByRole("dialog")).toBeVisible();
  // El iframe de YouTube es contenido de terceros: se excluye su interfaz
  // del análisis, pero el diálogo y sus controles sí se revisan.
  expect(
    await seriousViolations(page, ["iframe"]),
    "Violaciones en el vídeo del glosario",
  ).toEqual([]);
  await page.keyboard.press("Escape");

  await page.route("**/api/ai/extract", async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 600));
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        recipes: [
          {
            title: "Salteado de verduras",
            description: "Prepara el mise en place antes de saltear.",
            prepMinutes: 10,
            cookMinutes: 10,
            waitMinutes: null,
            servings: 2,
            servingsEstimated: false,
            difficulty: "easy",
            mealType: "dinner",
            dishType: "quick",
            category: "vegetables",
            cookingMethod: "fry",
            mainIngredient: "Verdura",
            ingredients: [
              {
                name: "Cebolla en juliana",
                quantity: 1,
                unit: "ud",
                note: null,
                firstStep: 1,
              },
            ],
            steps: [
              {
                instruction: "Saltea la cebolla en juliana.",
                durationSeconds: 300,
                temperatures: [],
              },
            ],
            miseEnPlace: ["Prepara el mise en place"],
            tags: [],
            equipment: [],
            macros: {
              kcal: 120,
              protein: 6,
              carbs: 10,
              fat: 4,
              estimated: true,
              basis: "per100g",
              totalGrams: 500,
            },
            sourceUrl: null,
            sourceKind: "text",
            styled: null,
            sourceThumbnailUrl: null,
          },
        ],
        warnings: [],
      }),
    });
  });

  for (const width of [375, 1280]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/recipes/new");
    await waitForHydration(page);
    expect(
      await seriousViolations(page),
      `Violaciones en la captura a ${width} px`,
    ).toEqual([]);
  }

  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/recipes/new");
  await waitForHydration(page);
  await page
    .getByLabel("URL del vídeo")
    .fill("https://www.youtube.com/watch?v=abc123");
  await page.getByRole("button", { name: "Extraer receta" }).click();

  await expect(page.getByText("Preparando tu receta")).toBeVisible();
  expect(await seriousViolations(page), "Violaciones en el progreso").toEqual(
    [],
  );

  await expect(page.getByText("Revisa la receta")).toBeVisible();
  expect(await seriousViolations(page), "Violaciones en la revisión").toEqual(
    [],
  );
});

test("el bloque de maridaje no introduce violaciones graves a 375 px", async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 812 });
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
  const email = await signIn(page, "a11y-pairing");
  const recipeId = await seedRecipe(email, {
    title: "Receta con maridaje",
    prepMinutes: 5,
    cookMinutes: 10,
    difficulty: "easy",
    mealType: "dinner",
    dishType: "quick",
    tags: ["cena"],
    ingredients: [
      { name: "Pescado", normalizedName: "pescado", quantity: 2, unit: null },
    ],
    steps: ["Fríe el pescado.", "Sirve."],
  });

  const profile: DishProfile = {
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

  await page.route("**/api/ai/pairings", async (route) => {
    const body = route.request().postDataJSON() as { locale: "es" | "en" };
    const recommendations = recommendPairing(profile, { locale: body.locale });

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

  await page.goto(`/recipes/${recipeId}`);
  await waitForHydration(page);
  await expect(page.getByText("Consumo responsable")).toBeVisible();

  expect(await seriousViolations(page)).toEqual([]);

  await page.getByRole("button", { name: "Acompañamientos" }).click();
  expect(await seriousViolations(page)).toEqual([]);

  await page.getByRole("button", { name: "Postres" }).click();
  expect(await seriousViolations(page)).toEqual([]);

  expect(await horizontalOverflow(page)).toBe(false);

  await page.getByRole("button", { name: "Bebidas" }).click();
  await page.setViewportSize({ width: 320, height: 812 });
  await expect(page.getByText("Consumo responsable")).toBeVisible();
  expect(await horizontalOverflow(page)).toBe(false);
});

test("la importación markdown no introduce violaciones graves", async ({
  page,
}) => {
  test.setTimeout(120_000);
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
  await signIn(page, "a11y-markdown");

  for (const width of [375, 1280]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/recipes/new");
    await waitForHydration(page);

    expect(
      await seriousViolations(page),
      `Violaciones en la captura con archivo a ${width} px`,
    ).toEqual([]);
  }

  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/recipes/new");
  await waitForHydration(page);
  await page.getByRole("button", { name: "Desde texto" }).click();
  await page.locator('input[type="file"]').setInputFiles({
    name: "recetas.md",
    mimeType: "text/markdown",
    buffer: Buffer.from(
      "# Tortilla de patatas\nIngredientes y pasos.\n# Croquetas\nIngredientes y pasos.",
    ),
  });
  await expect(
    page.getByText("2 recetas nuevas · 0 ya estaban importadas"),
  ).toBeVisible();

  await page.goto("/recipes/pending");
  await waitForHydration(page);
  expect(
    await seriousViolations(page),
    "Violaciones en la lista de pendientes",
  ).toEqual([]);

  await page.getByRole("link", { name: "Tortilla de patatas" }).click();
  await page.route("**/api/ai/extract", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        recipes: [
          {
            title: "Tortilla de patatas",
            description: null,
            prepMinutes: 5,
            cookMinutes: 15,
            waitMinutes: null,
            servings: 4,
            servingsEstimated: false,
            difficulty: "easy",
            mealType: "lunch",
            dishType: "quick",
            category: "eggs",
            cookingMethod: "pan",
            mainIngredient: "Patata",
            ingredients: [
              {
                name: "Patata",
                quantity: 1,
                unit: "kg",
                note: null,
                firstStep: 1,
              },
            ],
            steps: [
              {
                instruction: "Cuaja la tortilla.",
                durationSeconds: 300,
                temperatures: [],
              },
            ],
            miseEnPlace: null,
            tags: [],
            equipment: ["Sartén"],
            tips: [
              "Corta la cebolla en juliana.",
              "No cuajes demasiado la tortilla.",
            ],
            macros: {
              kcal: 150,
              protein: 8,
              carbs: 12,
              fat: 9,
              estimated: true,
              basis: "per100g",
              totalGrams: 650,
            },
            sourceUrl: null,
            sourceKind: "text",
            styled: null,
            sourceThumbnailUrl: null,
          },
        ],
        warnings: [],
      }),
    });
  });

  await page.getByRole("button", { name: "Extraer y revisar" }).click();
  await expect(
    page.getByRole("button", { name: "Guardar receta" }),
  ).toBeVisible();
  expect(
    await seriousViolations(page),
    "Violaciones en la revisión de una pendiente",
  ).toEqual([]);

  await page.getByRole("button", { name: "Guardar receta" }).click();
  await expect(page).toHaveURL(/\/recipes\/[0-9a-f-]{36}$/);
  await waitForHydration(page);
  await expect(
    page.getByRole("region", { name: "Consejos" }),
  ).toBeVisible();
  expect(
    await seriousViolations(page),
    "Violaciones en el detalle con consejos",
  ).toEqual([]);
});

test("las vistas principales se mantienen accesibles a 375 y 1280 px", async ({
  page,
}) => {
  const email = await signIn(page, "a11y-responsive");
  const recipeId = await seedRecipe(email, {
    title: "Receta accesible para anchos pequeños",
    prepMinutes: 5,
    cookMinutes: 10,
    difficulty: "easy",
    mealType: "dinner",
    dishType: "quick",
    tags: ["cena"],
    ingredients: [
      { name: "Tomates", normalizedName: "tomate", quantity: 2, unit: null },
    ],
    steps: ["Corta el tomate.", "Sirve."],
    stepDurations: [60, null],
  });

  const paths = [
    "/",
    "/recetario",
    `/recipes/${recipeId}`,
    "/recipes/new",
    "/recipes/pending",
    "/pantry",
    "/settings",
    "/glossary",
  ];

  for (const width of [375, 1280]) {
    await page.setViewportSize({ width, height: 900 });

    for (const path of paths) {
      await page.goto(path);
      await waitForHydration(page);

      expect(
        await seriousViolations(page),
        `Violaciones en ${path} a ${width} px`,
      ).toEqual([]);
    }

    await page.goto("/");
    await waitForHydration(page);
    await page
      .locator('section[aria-labelledby^="day-"]')
      .getByRole("button", { name: /Añadir receta/ })
      .first()
      .click();
    await expect(page.getByRole("dialog")).toBeVisible();

    expect(
      await seriousViolations(page),
      `Violaciones en el selector de receta a ${width} px`,
    ).toEqual([]);

    await page.keyboard.press("Escape");
  }
});
