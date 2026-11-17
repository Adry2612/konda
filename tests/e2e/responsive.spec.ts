import { expect, test, type Page } from "@playwright/test";
import { signIn, waitForHydration } from "./helpers/auth";
import { seedRecipe } from "./helpers/seed";

const WIDTHS = [375, 768, 1280];

const RECIPE_TITLE =
  "Cocido madrileño con legumbres y verduras de temporada";

const MARKDOWN = `# Tortilla de patatas
Ingredientes: patata, huevo y aceite.
Pasos: cuaja la tortilla.

# Croquetas de jamón
Ingredientes: harina, leche y jamón.
Pasos: forma las croquetas y fríelas.`;

async function expectNoHorizontalOverflow(page: Page, label: string) {
  const widths = await page.evaluate(() => ({
    scroll: document.documentElement.scrollWidth,
    client: document.documentElement.clientWidth,
  }));

  expect(
    widths.scroll,
    `${label} desborda horizontalmente (${widths.scroll} > ${widths.client})`,
  ).toBeLessThanOrEqual(widths.client + 1);
}

async function expectPrimaryActionVisible(page: Page, label: string) {
  const action = page.locator("main a, main button, main input").first();
  await expect(action, `${label} no muestra una acción principal`).toBeVisible();
}

test("las rutas principales se adaptan a 375, 768 y 1280 px", async ({
  page,
  browser,
}) => {
  test.setTimeout(240_000);

  const token = await signIn(page, "responsive");

  const recipeId = await seedRecipe(token, {
    title: RECIPE_TITLE,
    prepMinutes: 20,
    cookMinutes: 90,
    servings: 4,
    difficulty: "medium",
    mealType: "dinner",
    dishType: "spoon",
    tags: ["quick"],
    cookingMethod: "stew",
    mainIngredient: "Garbanzos",
    ingredients: [
      {
        name: "Garbanzos con un nombre deliberadamente largo para probar el reflujo",
        normalizedName: "garbanzos",
        quantity: 400,
        unit: "g",
      },
      {
        name: "Morcilla de Burgos",
        normalizedName: "morcilla",
        quantity: 2,
        unit: null,
      },
    ],
    steps: [
      "Pon los garbanzos en remojo la noche anterior y escurre bien antes de cocinar.",
      "Cuece el cocido a fuego lento durante una hora y media, retirando la espuma.",
      "Sirve en tres vuelcos: sopa, legumbres y carnes.",
    ],
    stepDurations: [60, 5400, null],
  });

  // Crea una receta pendiente sin clave para visitar su revisión.
  await page.goto("/recipes/new");
  await waitForHydration(page);
  await page.locator('input[type="file"]').setInputFiles({
    name: "recetas.md",
    mimeType: "text/markdown",
    buffer: Buffer.from(MARKDOWN),
  });
  await expect(
    page.getByText("2 recetas nuevas · 0 ya estaban importadas"),
  ).toBeVisible();
  await page.goto("/");
  await waitForHydration(page);
  await page.getByRole("link", { name: /2 pendientes/ }).click();
  await page.getByRole("link", { name: "Tortilla de patatas" }).click();
  const pendingPath = new URL(page.url()).pathname;

  const routes: Array<{ label: string; path: string }> = [
    { label: "biblioteca", path: "/" },
    { label: "recetario", path: "/recetario" },
    { label: "detalle de receta", path: `/recipes/${recipeId}` },
    { label: "captura", path: "/recipes/new" },
    { label: "pendientes", path: "/recipes/pending" },
    { label: "revisión pendiente", path: pendingPath },
    { label: "despensa", path: "/pantry" },
    { label: "ajustes", path: "/settings" },
    { label: "glosario", path: "/glossary" },
    { label: "Service Mode", path: `/recipes/${recipeId}/cook` },
  ];

  for (const width of WIDTHS) {
    await page.setViewportSize({ width, height: 900 });

    for (const route of routes) {
      await page.goto(route.path);
      await waitForHydration(page);

      await expectNoHorizontalOverflow(
        page,
        `${route.label} a ${width} px`,
      );
      await expectPrimaryActionVisible(page, route.label);
    }
  }

  for (const width of WIDTHS) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/");
    await waitForHydration(page);
    await page.getByRole("button", { name: /^Filtrar/ }).click();
    await expect(page.getByRole("dialog")).toBeVisible();
    await expectNoHorizontalOverflow(
      page,
      `menú de filtros a ${width} px`,
    );
    expect(
      await page.getByRole("dialog").evaluate(
        (element) => element.scrollWidth > element.clientWidth + 1,
      ),
      `el menú de filtros desborda a ${width} px`,
    ).toBe(false);
    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog")).toBeHidden();
  }

  const anonContext = await browser.newContext({
    viewport: { width: 375, height: 900 },
  });
  const anonPage = await anonContext.newPage();

  await anonPage.goto("/login");
  await waitForHydration(anonPage);
  await expectNoHorizontalOverflow(anonPage, "acceso a 375 px");
  await expect(
    anonPage.getByRole("button", { name: "Probar sin cuenta" }),
  ).toBeVisible();
  await anonContext.close();
});
