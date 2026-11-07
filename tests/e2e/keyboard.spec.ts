import { expect, test } from "@playwright/test";
import { signIn } from "./helpers/auth";

test("el enlace de salto y la navegación funcionan con teclado", async ({
  page,
}) => {
  await signIn(page, "keyboard");

  await page.keyboard.press("Tab");

  const skipLink = page.getByRole("link", { name: "Saltar al contenido" });
  await expect(skipLink).toBeFocused();
  await expect(skipLink).toBeVisible();

  const pantryLink = page.getByRole("link", { name: "Despensa" });
  await pantryLink.focus();
  await expect(pantryLink).toBeFocused();

  const outline = await pantryLink.evaluate((element) => {
    const style = window.getComputedStyle(element);
    return { style: style.outlineStyle, width: style.outlineWidth };
  });

  expect(outline.style).not.toBe("none");
  expect(outline.width).not.toBe("0px");

  await page.keyboard.press("Enter");

  await expect(page).toHaveURL(/\/pantry$/);
});
