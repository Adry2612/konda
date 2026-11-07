import { expect, test } from "@playwright/test";
import { waitForHydration } from "./helpers/auth";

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
