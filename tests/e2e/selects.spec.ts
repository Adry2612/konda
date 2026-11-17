import { expect, test } from "@playwright/test";
import { signIn, waitForHydration } from "./helpers/auth";

test("los selectores reservan espacio para el chevron a 375 y 1280 px", async ({
  page,
}) => {
  await signIn(page, "selects");

  for (const width of [375, 1280]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/");
    await waitForHydration(page);
    await page.getByRole("button", { name: /^Filtrar/ }).click();

    const selects = page.locator("select");
    await expect(selects).toHaveCount(3);

    for (let index = 0; index < 3; index += 1) {
      const select = selects.nth(index);
      const padding = await select.evaluate((node) =>
        Number.parseFloat(getComputedStyle(node).paddingRight),
      );

      expect(padding, `padding derecho a ${width} px`).toBeGreaterThanOrEqual(
        32,
      );
      await expect(
        select.locator("xpath=..").locator('svg[aria-hidden="true"]'),
      ).toHaveCount(1);
    }

    const overflow = await page.evaluate(
      () =>
        document.documentElement.scrollWidth >
        document.documentElement.clientWidth,
    );
    expect(overflow, `Desbordamiento a ${width} px`).toBe(false);

    await page.keyboard.press("Escape");
  }

  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/");
  await waitForHydration(page);
  await page.getByRole("button", { name: /^Filtrar/ }).click();

  await page.getByLabel("Buscar").focus();
  await page.keyboard.press("Tab");

  await expect(page.locator('button[aria-pressed]:focus')).toHaveCount(1);
});
