import { expect, test } from "@playwright/test";
import { signIn, waitForHydration } from "./helpers/auth";
import { seedRecipe } from "./helpers/seed";

test("anota términos, abre la definición y consulta el glosario", async ({
  page,
}) => {
  const token = await signIn(page, "glossary");
  const id = await seedRecipe(token, {
    title: "Salteado de verduras",
    prepMinutes: 10,
    cookMinutes: 10,
    difficulty: "easy",
    mealType: "dinner",
    dishType: "quick",
    tags: [],
    miseEnPlace: [
      "Prepara el mise en place",
      "Corta la cebolla en juliana",
    ],
    ingredients: [
      {
        name: "Cebolla",
        normalizedName: "cebolla",
        quantity: 1,
        unit: "ud",
      },
    ],
    steps: ["Saltea la cebolla en juliana hasta que esté tierna."],
  });

  await page.goto(`/recipes/${id}`);
  await waitForHydration(page);

  const term = page.getByRole("button", { name: "Saltea" });
  await expect(term).toBeVisible();

  await term.focus();
  await page.keyboard.press("Enter");

  const dialog = page.getByRole("dialog", {
    name: "Definición de saltear",
  });

  await expect(dialog).toBeVisible();
  await expect(dialog.getByText(/Cocinar a fuego alto/)).toBeVisible();

  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();

  await term.click();
  await dialog.getByRole("link", { name: "Ver en el glosario" }).click();

  await expect(page).toHaveURL(/\/glossary#saltear$/);
  await expect(page.locator("#saltear")).toBeVisible();

  await page.getByLabel("Buscar en el glosario").fill("bano maria");
  await page.getByRole("button", { name: "Buscar" }).click();

  await expect(
    page.getByRole("heading", { name: /baño maría/i }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: /saltear/i }),
  ).toHaveCount(0);

  await page.getByLabel("Buscar en el glosario").fill("");
  await page.getByRole("button", { name: "Buscar" }).click();
  await expect(
    page.getByRole("heading", { name: "Glosario", level: 1 }),
  ).toBeVisible();

  await page.getByLabel("Buscar en el glosario").fill("zzzz-no-existe");
  await page.getByRole("button", { name: "Buscar" }).click();
  await expect(page.getByText("Sin resultados")).toBeVisible();
  await page.getByRole("link", { name: "Limpiar búsqueda" }).click();

  await page.getByRole("link", { name: "Técnicas" }).click();

  await expect(page).toHaveURL(/type=technique/);
  await expect(
    page.getByRole("link", { name: "Técnicas" }),
  ).toHaveAttribute("aria-current", "page");

  await page.getByRole("button", { name: "en", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Glossary", level: 1 }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Glossary" }),
  ).toHaveAttribute("aria-current", "page");
});

test("el acceso al glosario no desborda a 375 px", async ({ page }) => {
  await signIn(page, "glossary-mobile");
  await page.setViewportSize({ width: 375, height: 800 });

  await page.getByRole("link", { name: "Glosario" }).click();

  await expect(
    page.getByRole("heading", { name: "Glosario", level: 1 }),
  ).toBeVisible();

  const overflow = await page.evaluate(
    () =>
      document.documentElement.scrollWidth >
      document.documentElement.clientWidth,
  );

  expect(overflow).toBe(false);
});

test("abre el vídeo de ejemplo de una técnica", async ({ page }) => {
  await signIn(page, "glossary-video");
  await page.goto("/glossary");
  await waitForHydration(page);

  const entry = page.locator("#juliana");
  await entry.scrollIntoViewIfNeeded();
  await expect(entry.getByText("Vídeo", { exact: true })).toBeVisible();

  const trigger = entry.getByRole("button", {
    name: "Reproducir ejemplo: Cortar en juliana",
  });

  await expect(trigger).toBeVisible();
  await expect(page.locator("iframe")).toHaveCount(0);

  await trigger.click();

  const dialog = page.getByRole("dialog", {
    name: "Cortar en juliana",
  });

  await expect(dialog).toBeVisible();
  await expect(dialog.locator("iframe")).toHaveAttribute(
    "src",
    /youtube-nocookie\.com\/embed\/pqiZ9On4l5s\?.*start=113.*end=191/,
  );
  await expect(
    dialog.getByRole("link", { name: "Ver en YouTube" }),
  ).toHaveAttribute(
    "href",
    "https://www.youtube.com/watch?v=pqiZ9On4l5s&t=113s",
  );

  await page.keyboard.press("Escape");

  await expect(dialog).toBeHidden();
  await expect(trigger).toBeFocused();
});
