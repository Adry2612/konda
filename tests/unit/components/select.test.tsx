import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { Select } from "@/components/ui/select";

describe("Select", () => {
  it("renderiza las opciones y conserva el valor", () => {
    render(
      <Select aria-label="Categoría" defaultValue="rice">
        <option value="">Todas</option>
        <option value="rice">Arroces</option>
        <option value="pasta">Pastas</option>
      </Select>,
    );

    const select = screen.getByRole("combobox", { name: "Categoría" });

    expect(select).toHaveValue("rice");
    expect(screen.getByRole("option", { name: "Pastas" })).toBeInTheDocument();
  });

  it("reserva espacio para el indicador y lo oculta a lectura", () => {
    const { container } = render(
      <Select aria-label="Categoría">
        <option value="rice">Arroces</option>
      </Select>,
    );

    const select = screen.getByRole("combobox", { name: "Categoría" });

    expect(select.className).toContain("pr-10");
    expect(select.className).toContain("appearance-none");
    expect(container.querySelector('[aria-hidden="true"]')).not.toBeNull();
  });

  it("mantiene el foco visible por teclado", async () => {
    render(
      <Select aria-label="Categoría">
        <option value="rice">Arroces</option>
      </Select>,
    );

    await userEvent.tab();

    expect(screen.getByRole("combobox", { name: "Categoría" })).toHaveFocus();
  });
});
