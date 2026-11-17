import { expect, test } from "@playwright/test";
import { waitForHydration } from "./helpers/auth";

test("el acceso usa el sello rojo de Konda", async ({ page }) => {
  await page.goto("/login");

  const logo = page.getByRole("img", { name: "Konda" });

  await expect(logo).toBeVisible();
  await expect(logo).toHaveAttribute("src", /konda-red\.png/);
});

test("el acceso ofrece Google e invitado y oculta el correo por defecto", async ({
  page,
}) => {
  await page.goto("/login");

  await expect(
    page.getByRole("button", { name: "Continuar con Google" }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Probar sin cuenta" }),
  ).toBeVisible();
  await expect(page.getByLabel("Correo electrónico")).toHaveCount(0);
});

test("los errores de OAuth vuelven al acceso con un mensaje comprensible", async ({
  page,
}) => {
  await page.goto("/auth/callback?error=access_denied");

  await expect(page).toHaveURL(/\/login\?error=oauth/);
  await expect(page.locator("#login-error")).toContainText(
    "No se pudo completar el acceso",
  );
  await expect(
    page.getByRole("button", { name: "Continuar con Google" }),
  ).toBeVisible();
});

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
    page.getByRole("button", { name: "Continuar con Google" }),
  ).toBeVisible();
});
