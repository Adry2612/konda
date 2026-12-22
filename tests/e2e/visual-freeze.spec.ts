import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { expect, test, type Page } from "@playwright/test";
import { signIn, waitForHydration } from "./helpers/auth";
import { seedRecipe } from "./helpers/seed";
import { recommendPairing } from "../../lib/pairings/engine";
import type {
  DishProfile,
  PairingRecipeCandidate,
} from "../../lib/pairings/schema";

const FIXTURE_PATH = "tests/e2e/fixtures/visual-freeze.json";
const UPDATE = process.env.VISUAL_FREEZE_UPDATE === "1";

type ViewKey =
  | "capture"
  | "pairing"
  | "service-mode"
  | "video-player"
  | "pending-review";

type FrozenStyle = {
  fontSize: string;
  lineHeight: string;
  color: string;
  fontFamily: string;
};

const SELECTORS: Record<ViewKey, Record<string, string>> = {
  capture: {
    title: "main h1",
    ticketLabel: "#source-ticket-title",
    textarea: "#source-text",
    submit: 'form button[type="submit"]',
  },
  pairing: {
    title: "#pairing-title",
    tab: 'section[aria-labelledby="pairing-title"] [role="group"] button',
    bottle: 'section[aria-labelledby="pairing-title"] li p.break-words',
  },
  "service-mode": {
    title: "header h1",
    progress: "header span.font-mono",
    step: "main p.font-display",
    timer: "main p.tabular-nums",
    mise: "aside h2",
  },
  "video-player": {
    wrapper: '[data-platform="tiktok"]',
    title: '[data-platform="tiktok"] p.line-clamp-2',
    time: '[data-platform="tiktok"] span.font-mono',
    center: '[data-platform="tiktok"] > button',
  },
  "pending-review": {
    title: "h1",
    noKeyTitle: 'section[role="status"] h2',
    noKeyAction: 'section[role="status"] a',
  },
};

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

const markdown = `---
title: Tortilla de patatas
---
# Tortilla de patatas
Ingredientes: patata, huevo y aceite.
Pasos: cuaja la tortilla.

# Croquetas
Ingredientes: harina, leche y jamón.
Pasos: forma las croquetas y fríelas.`;

async function readStyles(
  page: Page,
  selectors: Record<string, string>,
): Promise<Record<string, FrozenStyle>> {
  const entries: Array<[string, FrozenStyle]> = [];

  for (const [key, selector] of Object.entries(selectors)) {
    const locator = page.locator(selector).first();
    await expect(locator, `${key} (${selector})`).toBeVisible();

    const styles = await locator.evaluate((element) => {
      const computed = getComputedStyle(element);
      return {
        fontSize: computed.fontSize,
        lineHeight: computed.lineHeight,
        color: computed.color,
        fontFamily: computed.fontFamily,
      };
    });

    entries.push([key, styles]);
  }

  return Object.fromEntries(entries);
}

test.use({ viewport: { width: 1280, height: 900 } });

test("congela los estilos de las cinco vistas refactorizadas", async ({
  page,
}) => {
  test.setTimeout(180_000);

  const captured: Record<string, Record<string, FrozenStyle>> = {};

  const accessToken = await signIn(page, "visual-freeze");

  await page.evaluate(() => {
    window.localStorage.setItem(
      "konda.ai",
      JSON.stringify({
        provider: "gemini",
        apiKey: "clave-e2e",
        validatedAt: new Date().toISOString(),
      }),
    );
  });

  // Reproductor social: ruta de desarrollo con la sesión de la prueba.
  await page.goto("/dev/player-preview");
  await waitForHydration(page);
  captured["video-player"] = await readStyles(
    page,
    SELECTORS["video-player"],
  );

  // Captura.
  await page.goto("/recipes/new");
  await waitForHydration(page);
  await page.getByRole("button", { name: "Desde texto" }).click();
  captured.capture = await readStyles(page, SELECTORS.capture);

  // Receta sembrada para maridaje y Service Mode.
  const recipeId = await seedRecipe(accessToken, {
    title: "Pescado frito",
    prepMinutes: 10,
    cookMinutes: 10,
    servings: 2,
    difficulty: "easy",
    mealType: "dinner",
    dishType: "quick",
    tags: ["quick"],
    cookingMethod: "fry",
    mainIngredient: "Pescado",
    ingredients: [
      {
        name: "Pescado",
        normalizedName: "pescado",
        quantity: 2,
        unit: "filetes",
      },
    ],
    steps: ["Fríe el pescado.", "Sirve con limón."],
    stepDurations: [300, null],
  });

  const candidates: PairingRecipeCandidate[] = [];
  await page.route("**/api/ai/pairings", async (route) => {
    const body = route.request().postDataJSON() as { locale: "es" | "en" };
    const recommendations = recommendPairing(friedFish, {
      locale: body.locale,
      recipes: candidates,
      excludeRecipeId: recipeId,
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

  // Maridaje dentro del detalle.
  await page.goto(`/recipes/${recipeId}`);
  await waitForHydration(page);
  await expect(
    page.getByRole("heading", { name: "Para acompañar" }),
  ).toBeVisible();
  await expect(page.getByText("Cava brut nature").first()).toBeVisible();
  captured.pairing = await readStyles(page, SELECTORS.pairing);

  // Service Mode.
  await page.goto(`/recipes/${recipeId}/cook`);
  await waitForHydration(page);
  await expect(page.getByText("Mise en place")).toBeVisible();
  captured["service-mode"] = await readStyles(page, SELECTORS["service-mode"]);

  // Revisión pendiente sin clave.
  await page.evaluate(() => window.localStorage.removeItem("konda.ai"));
  await page.goto("/recipes/new");
  await waitForHydration(page);
  await page.locator('input[type="file"]').setInputFiles({
    name: "recetas.md",
    mimeType: "text/markdown",
    buffer: Buffer.from(markdown),
  });
  await expect(
    page.getByText("2 recetas nuevas · 0 ya estaban importadas"),
  ).toBeVisible();
  await page.goto("/recetario");
  await waitForHydration(page);
  await page.getByRole("link", { name: /pendientes/ }).click();
  await page.getByRole("link", { name: "Tortilla de patatas" }).click();
  await expect(page.getByText("Falta tu clave de IA")).toBeVisible();
  captured["pending-review"] = await readStyles(
    page,
    SELECTORS["pending-review"],
  );

  if (UPDATE) {
    mkdirSync("tests/e2e/fixtures", { recursive: true });
    writeFileSync(FIXTURE_PATH, `${JSON.stringify(captured, null, 2)}\n`);

    return;
  }

  const baseline = JSON.parse(
    readFileSync(FIXTURE_PATH, "utf8"),
  ) as Record<string, Record<string, FrozenStyle>>;

  expect(captured).toEqual(baseline);
});
