import { expect, test } from "@playwright/test";
import { signIn } from "./helpers/auth";

const SENTINEL = "AIzaSyCLAVE-QUE-NO-DEBE-SALIR-4321";

test("la clave vive solo en el navegador y se puede eliminar", async ({
  page,
  context,
}) => {
  await page.route("**/api/ai/validate", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ ok: true, provider: "gemini" }),
    });
  });

  await signIn(page, "credentials");
  await page.goto("/settings");

  await page.getByLabel("Clave de API").fill(SENTINEL);
  await page.getByRole("button", { name: "Validar y guardar" }).click();

  await expect(page.getByText("••••••••4321")).toBeVisible();

  const cookies = await context.cookies();
  expect(cookies.map((cookie) => cookie.value).join(" ")).not.toContain(
    SENTINEL,
  );

  const stored = await page.evaluate(() =>
    window.localStorage.getItem("konda.ai"),
  );
  expect(stored).toContain(SENTINEL);

  await page.reload();
  await expect(page.getByText("••••••••4321")).toBeVisible();
  await expect(page.getByText(SENTINEL)).toHaveCount(0);

  await page.getByRole("button", { name: "Eliminar" }).click();
  await page.getByRole("button", { name: "Sí, eliminar la clave" }).click();

  await expect(page.getByLabel("Clave de API")).toHaveValue("");

  const afterDelete = await page.evaluate(() =>
    window.localStorage.getItem("konda.ai"),
  );
  expect(afterDelete).toBeNull();
});
