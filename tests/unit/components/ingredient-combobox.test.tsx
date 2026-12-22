import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { NextIntlClientProvider } from "next-intl";
import { useState } from "react";
import { describe, expect, it } from "vitest";
import es from "@/messages/es.json";
import { IngredientCombobox } from "@/components/pantry/ingredient-combobox";

function Harness({
  history = [],
  initial = "",
}: {
  history?: Array<{ name: string; normalizedName: string }>;
  initial?: string;
}) {
  const [value, setValue] = useState(initial);

  return (
    <IngredientCombobox
      history={history}
      id="pantry-name"
      label="Ingrediente"
      onChange={setValue}
      placeholder="Tomates"
      value={value}
    />
  );
}

function renderCombobox(
  history: Array<{ name: string; normalizedName: string }> = [],
  initial = "",
) {
  render(
    <NextIntlClientProvider locale="es" messages={es}>
      <Harness history={history} initial={initial} />
    </NextIntlClientProvider>,
  );
}

describe("IngredientCombobox", () => {
  it("muestra sugerencias del catálogo y del historial mientras se escribe", async () => {
    renderCombobox([
      { name: "Tomate seco", normalizedName: "tomate seco" },
    ]);

    const input = screen.getByRole("combobox", { name: "Ingrediente" });
    await userEvent.type(input, "tom");

    expect(input).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByRole("listbox")).toBeVisible();
    expect(screen.getByRole("option", { name: "Tomate seco" })).toBeVisible();
    expect(screen.getAllByRole("option").length).toBeGreaterThan(1);
  });

  it("elige una sugerencia con las flechas y Intro", async () => {
    renderCombobox();

    const input = screen.getByRole("combobox", { name: "Ingrediente" });
    await userEvent.type(input, "tom");
    await userEvent.keyboard("{ArrowDown}{Enter}");

    expect(input).toHaveValue("tomillo");
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
  });

  it("cierra el listado con Escape y permite el nombre libre", async () => {
    renderCombobox();

    const input = screen.getByRole("combobox", { name: "Ingrediente" });
    await userEvent.type(input, "tom");
    await userEvent.keyboard("{Escape}");

    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();

    await userEvent.clear(input);
    await userEvent.type(input, "Comino molido");

    expect(input).toHaveValue("Comino molido");
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
  });

  it("no muestra listado cuando no hay coincidencias", async () => {
    renderCombobox();

    const input = screen.getByRole("combobox", { name: "Ingrediente" });
    await userEvent.type(input, "zzzz");

    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
  });
});
