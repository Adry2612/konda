import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { NextIntlClientProvider } from "next-intl";
import { beforeEach, describe, expect, it, vi } from "vitest";
import es from "@/messages/es.json";
import { PantryManager } from "@/app/(app)/pantry/pantry-manager";

const mocks = vi.hoisted(() => ({
  refresh: vi.fn(),
  addPantryItem: vi.fn(),
  updatePantryItem: vi.fn(),
  deletePantryItem: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: mocks.refresh }),
}));

vi.mock("@/app/(app)/pantry/actions", () => ({
  addPantryItem: mocks.addPantryItem,
  updatePantryItem: mocks.updatePantryItem,
  deletePantryItem: mocks.deletePantryItem,
}));

const history = [
  { name: "Tomate seco", normalizedName: "tomate seco" },
];

function renderManager() {
  render(
    <NextIntlClientProvider locale="es" messages={es}>
      <PantryManager history={history} items={[]} />
    </NextIntlClientProvider>,
  );
}

describe("PantryManager con sugerencias", () => {
  beforeEach(() => {
    mocks.refresh.mockReset();
    mocks.addPantryItem.mockReset().mockResolvedValue({ ok: true });
  });

  it("rellena el nombre canónico al elegir una sugerencia", async () => {
    renderManager();

    const input = screen.getByRole("combobox", { name: "Ingrediente" });
    await userEvent.type(input, "tom");
    await userEvent.click(screen.getByRole("option", { name: "tomate" }));
    await userEvent.click(
      screen.getByRole("button", { name: "Añadir a la despensa" }),
    );

    await waitFor(() =>
      expect(mocks.addPantryItem).toHaveBeenCalledWith({
        name: "tomate",
        quantity: "",
        unit: "",
      }),
    );
  });

  it("permite guardar un nombre libre sin elegir sugerencia", async () => {
    renderManager();

    const input = screen.getByRole("combobox", { name: "Ingrediente" });
    await userEvent.type(input, "Comino molido");
    await userEvent.click(
      screen.getByRole("button", { name: "Añadir a la despensa" }),
    );

    await waitFor(() =>
      expect(mocks.addPantryItem).toHaveBeenCalledWith({
        name: "Comino molido",
        quantity: "",
        unit: "",
      }),
    );
  });

  it("no muestra sugerencias sin coincidencias", async () => {
    renderManager();

    const input = screen.getByRole("combobox", { name: "Ingrediente" });
    await userEvent.type(input, "zzzz");

    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
  });
});
