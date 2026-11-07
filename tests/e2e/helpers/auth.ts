import { expect, type Page } from "@playwright/test";

export async function waitForHydration(page: Page): Promise<void> {
  await expect(page.locator("html")).toHaveAttribute("data-hydrated", "true");
}

/**
 * Entra como invitado y devuelve el `access_token` de la sesión anónima. Las
 * pruebas siembran datos con la propia sesión, así que no necesitan correo,
 * servidor de correo local ni la clave de servicio.
 */
export async function signIn(page: Page, _label = "e2e"): Promise<string> {
  void _label;

  await page.goto("/login");
  await waitForHydration(page);

  await page.getByRole("button", { name: "Probar sin cuenta" }).click();
  await expect(page).not.toHaveURL(/\/login/);
  await waitForHydration(page);

  const cookies = await page.context().cookies();
  const chunks = cookies
    .filter((cookie) => /-auth-token(\.\d+)?$/.test(cookie.name))
    .sort((a, b) => a.name.localeCompare(b.name));

  if (chunks.length === 0) {
    throw new Error("No se encontró la cookie de sesión de Supabase");
  }

  const raw = chunks.map((cookie) => cookie.value).join("");
  const decoded = raw.startsWith("base64-")
    ? Buffer.from(raw.slice("base64-".length), "base64url").toString("utf8")
    : raw;
  const session = JSON.parse(decoded) as { access_token?: unknown };
  const accessToken = session.access_token;

  if (typeof accessToken !== "string") {
    throw new Error("La sesión de invitado no contiene un access_token");
  }

  return accessToken;
}
