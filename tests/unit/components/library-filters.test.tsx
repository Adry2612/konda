import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { NextIntlClientProvider } from "next-intl";
import { beforeEach, describe, expect, it, vi } from "vitest";
import es from "@/messages/es.json";
import { LibraryFiltersForm } from "@/components/library/library-filters";
import type { LibraryFilters } from "@/lib/recipes/filters";

const mocks = vi.hoisted(() => ({ push: vi.fn() }));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: mocks.push }),
  usePathname: () => "/",
}));

const initial: LibraryFilters = {
  search: "",
  mealType: null,
  dishType: null,
  category: null,
  maxMinutes: null,
};

function renderFilters(overrides: Partial<LibraryFilters> = {}) {
  render(
    <NextIntlClientProvider locale="es" messages={es}>
      <LibraryFiltersForm initial={{ ...initial, ...overrides }} />
    </NextIntlClientProvider>,
  );
}

describe("LibraryFiltersForm", () => {
  beforeEach(() => {
    mocks.push.mockReset();
  });

  it("abre el menú y filtra por la portada de una categoría", async () => {
    renderFilters();

    await userEvent.click(screen.getByRole("button", { name: /Filtrar/ }));
    expect(screen.getByRole("dialog")).toBeVisible();

    await userEvent.click(screen.getByRole("button", { name: /Arroces/ }));
    await userEvent.click(
      screen.getByRole("button", { name: "Aplicar filtros" }),
    );

    expect(mocks.push).toHaveBeenCalledWith("/?category=rice");
  });

  it("combina categoría, comida y tiempo máximo", async () => {
    renderFilters();

    await userEvent.click(screen.getByRole("button", { name: /Filtrar/ }));
    await userEvent.click(screen.getByRole("button", { name: /Arroces/ }));
    await userEvent.selectOptions(screen.getByLabelText("Tipo de comida"), "lunch");
    await userEvent.selectOptions(screen.getByLabelText("Tiempo máximo"), "30");
    await userEvent.click(
      screen.getByRole("button", { name: "Aplicar filtros" }),
    );

    expect(mocks.push).toHaveBeenCalledWith(
      "/?meal=lunch&category=rice&max=30",
    );
  });

  it("quita un filtro activo desde el chip", async () => {
    renderFilters({ category: "rice" });

    await userEvent.click(screen.getByRole("button", { name: /Filtrar/ }));
    await userEvent.click(
      screen.getByRole("button", { name: "Quitar filtro Arroces" }),
    );
    await userEvent.click(
      screen.getByRole("button", { name: "Aplicar filtros" }),
    );

    expect(mocks.push).toHaveBeenCalledWith("/");
  });

  it("limpia todos los filtros y vuelve a la biblioteca", async () => {
    renderFilters({ category: "rice", mealType: "dinner" });

    await userEvent.click(screen.getByRole("button", { name: /Filtrar/ }));
    await userEvent.click(
      screen.getByRole("button", { name: "Limpiar filtros" }),
    );

    expect(mocks.push).toHaveBeenCalledWith("/");
  });

  it("mantiene la categoría seleccionable si falta la portada", async () => {
    renderFilters();

    await userEvent.click(screen.getByRole("button", { name: /Filtrar/ }));

    const cover = screen.getByAltText("Portada de Arroces");
    fireEvent.error(cover);

    const category = screen.getByRole("button", { name: /Arroces/ });
    expect(category).toBeVisible();

    await userEvent.click(category);
    await userEvent.click(
      screen.getByRole("button", { name: "Aplicar filtros" }),
    );

    expect(mocks.push).toHaveBeenCalledWith("/?category=rice");
  });
});
