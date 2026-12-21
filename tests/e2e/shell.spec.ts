import { expect, test } from "@playwright/test";
import { signIn } from "./helpers/auth";

test("la navegación marca la sección activa", async ({ page }) => {
  await signIn(page, "nav");

  await expect(page.getByRole("link", { name: "Inicio" })).toHaveAttribute(
    "aria-current",
    "page",
  );

  await page.getByRole("link", { name: "Despensa" }).click();

  await expect(page).toHaveURL(/\/pantry$/);
  await expect(page.getByRole("link", { name: "Despensa" })).toHaveAttribute(
    "aria-current",
    "page",
  );
  await expect(
    page.getByRole("heading", { name: "Despensa", level: 1 }),
  ).toBeVisible();

  await page.goto("/recipes/new");
  await expect(page.getByRole("link", { name: "Inicio" })).toHaveAttribute(
    "aria-current",
    "page",
  );
});

test("el idioma cambia sin recargar y persiste al recargar", async ({ page }) => {
  await signIn(page, "locale");

  await page.getByRole("button", { name: "en", exact: true }).click();

  await expect(page.getByRole("link", { name: "Pantry" })).toBeVisible();

  await page.getByRole("link", { name: "Pantry" }).click();
  await expect(
    page.getByRole("heading", { name: "Pantry", level: 1 }),
  ).toBeVisible();

  await page.getByRole("link", { name: "Settings" }).click();
  await expect(
    page.getByRole("heading", { name: "Settings", level: 1 }),
  ).toBeVisible();

  await page.getByRole("link", { name: "Home" }).click();
  await expect(
    page.getByRole("heading", { name: "Your week", level: 1 }),
  ).toBeVisible();

  await page.reload();

  await expect(page.getByRole("link", { name: "Pantry" })).toBeVisible();
  await expect(page.getByRole("button", { name: "en", exact: true })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
});

test("la cabecera no desborda a 320 y 375 px", async ({ page }) => {
  await signIn(page, "mobile");

  for (const width of [320, 375]) {
    await page.setViewportSize({ width, height: 800 });

    const overflow = await page.evaluate(
      () =>
        document.documentElement.scrollWidth >
        document.documentElement.clientWidth,
    );

    expect(overflow, `Desbordamiento a ${width} px`).toBe(false);
  }

  await expect(page.getByRole("link", { name: "Despensa" })).toBeVisible();
});

test("cerrar sesión devuelve al acceso y bloquea la ruta privada", async ({
  page,
}) => {
  await signIn(page, "logout");

  await page.getByRole("button", { name: "Cerrar sesión" }).click();

  await expect(page).toHaveURL(/\/login$/);

  await page.goto("/");

  await expect(page).toHaveURL(/\/login\?next=%2F/);
});
