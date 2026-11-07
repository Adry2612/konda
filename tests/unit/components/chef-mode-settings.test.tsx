import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { NextIntlClientProvider } from "next-intl";
import { beforeEach, describe, expect, it } from "vitest";
import es from "@/messages/es.json";
import { ChefModeSettings } from "@/app/(app)/settings/chef-mode-settings";
import { CHEF_MODE_STORAGE_KEY } from "@/lib/chef-modes/preference";

function renderSettings() {
  return render(
    <NextIntlClientProvider locale="es" messages={es}>
      <ChefModeSettings />
    </NextIntlClientProvider>,
  );
}

describe("ChefModeSettings", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it("empieza desactivado y con la descripción del modo", () => {
    renderSettings();

    expect(
      screen.getByRole("switch", { name: "Activar el modo The Bear" }),
    ).toHaveAttribute("aria-checked", "false");
    expect(screen.getByText("Desactivado")).toBeInTheDocument();
    expect(
      screen.getByText(/No cambia los ingredientes, las cantidades/),
    ).toBeInTheDocument();
  });

  it("activa el modo y lo conserva entre montajes", async () => {
    const { unmount } = renderSettings();
    const user = userEvent.setup();

    await user.click(
      screen.getByRole("switch", { name: "Activar el modo The Bear" }),
    );

    expect(window.localStorage.getItem(CHEF_MODE_STORAGE_KEY)).toBe("bear");
    expect(
      screen.getByRole("switch", { name: "Activar el modo The Bear" }),
    ).toHaveAttribute("aria-checked", "true");
    expect(screen.getByText("Activado")).toBeInTheDocument();

    unmount();
    renderSettings();

    expect(
      screen.getByRole("switch", { name: "Activar el modo The Bear" }),
    ).toHaveAttribute("aria-checked", "true");
  });

  it("se puede desactivar de nuevo", async () => {
    renderSettings();
    const user = userEvent.setup();
    const toggle = screen.getByRole("switch", {
      name: "Activar el modo The Bear",
    });

    await user.click(toggle);
    await user.click(toggle);

    expect(window.localStorage.getItem(CHEF_MODE_STORAGE_KEY)).toBeNull();
    expect(
      screen.getByRole("switch", { name: "Activar el modo The Bear" }),
    ).toHaveAttribute("aria-checked", "false");
  });
});
