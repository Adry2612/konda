import { expect, test, type Page } from "@playwright/test";
import { signIn, waitForHydration } from "./helpers/auth";
import { seedRecipe } from "./helpers/seed";

async function horizontalOverflow(page: Page): Promise<boolean> {
  return page.evaluate(
    () =>
      document.documentElement.scrollWidth >
      document.documentElement.clientWidth,
  );
}

test("el bloque de consejos mantiene la etiqueta dentro del borde sin desbordar a 375 y 1280 px", async ({
  page,
}) => {
  const email = await signIn(page, "tips-block");
  const recipeId = await seedRecipe(email, {
    title: "Tortilla con consejos",
    prepMinutes: 5,
    cookMinutes: 15,
    difficulty: "easy",
    mealType: "lunch",
    dishType: "quick",
    tags: [],
    ingredients: [
      { name: "Patata", normalizedName: "patata", quantity: 1, unit: "kg" },
    ],
    steps: ["Cuaja la tortilla.", "Deja reposar."],
    tips: [
      "Corta la cebolla en juliana.",
      "No cuajes demasiado la tortilla.",
    ],
  });

  for (const width of [375, 1280]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto(`/recipes/${recipeId}`);
    await waitForHydration(page);

    const heading = page.getByRole("heading", {
      level: 2,
      name: "Consejos",
    });
    const region = page.getByRole("region", { name: "Consejos" });
    const block = region.locator("[data-tips-block]");

    await expect(heading).toBeVisible();
    await expect(block).toBeVisible();
    await expect(block).toHaveCSS("background-color", "rgb(245, 138, 147)");
    await expect(region.locator("li").first()).toHaveCSS(
      "color",
      "rgb(107, 18, 28)",
    );
    await expect(heading).toHaveCSS("background-color", "rgb(18, 18, 18)");
    await expect(heading).toHaveCSS("text-transform", "uppercase");
    await expect(heading).toHaveCSS("font-family", /mono/i);

    const headingBox = await heading.boundingBox();
    const blockBox = await block.boundingBox();

    expect(headingBox).not.toBeNull();
    expect(blockBox).not.toBeNull();

    if (!headingBox || !blockBox) {
      throw new Error("No se pudieron medir la etiqueta y el bloque");
    }

    expect(headingBox.y).toBeGreaterThanOrEqual(blockBox.y);
    expect(headingBox.y + headingBox.height).toBeLessThanOrEqual(
      blockBox.y + blockBox.height,
    );
    expect(headingBox.x).toBeGreaterThanOrEqual(0);
    expect(headingBox.x + headingBox.width).toBeLessThanOrEqual(width);
    expect(await horizontalOverflow(page), `Desborde a ${width} px`).toBe(
      false,
    );
  }
});
