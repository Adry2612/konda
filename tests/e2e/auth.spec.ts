import { expect, test } from "@playwright/test";
import { waitForHydration } from "./helpers/auth";

test("una ruta privada se conserva tras entrar como invitado", async ({
  page,
}) => {
  await page.goto("/recipes/abc");

  await expect(page).toHaveURL(/\/login\?next=%2Frecipes%2Fabc/);

  await waitForHydration(page);
  await page.getByRole("button", { name: "Probar sin cuenta" }).click();

  await expect(page).toHaveURL(/\/recipes\/abc$/);
});

test("un enlace inválido ofrece solicitar uno nuevo", async ({ page }) => {
  await page.goto("/auth/callback?code=codigo-invalido");

  await expect(page).toHaveURL(/\/login\?error=expired/);
  await expect(page.locator("#login-error")).toContainText("caducado");
  await expect(
    page.getByRole("button", { name: "Enviar enlace de acceso" }),
  ).toBeVisible();
});
