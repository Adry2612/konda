import { expect, test } from "@playwright/test";
import { waitForHydration } from "./helpers/auth";

test("se puede entrar sin correo como invitado y la sesión persiste", async ({
  page,
}) => {
  await page.goto("/login");
  await waitForHydration(page);

  await expect(
    page.getByText(/La sesión de invitado queda ligada a este navegador/),
  ).toBeVisible();

  await page.getByRole("button", { name: "Probar sin cuenta" }).click();

  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByRole("link", { name: "Despensa" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Biblioteca" })).toBeVisible();

  await page.reload();

  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByRole("heading", { name: "Biblioteca" })).toBeVisible();
});
