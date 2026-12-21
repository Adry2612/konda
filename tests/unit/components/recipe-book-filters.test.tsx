import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { NextIntlClientProvider } from "next-intl";
import { beforeEach, describe, expect, it, vi } from "vitest";
import es from "@/messages/es.json";
import { RecipeBookFilters } from "@/components/recipe-book/filters";
import type { LibraryFilters } from "@/lib/recipes/filters";

const mocks = vi.hoisted(() => ({ push: vi.fn() }));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: mocks.push }),
  usePathname: () => "/recetario",
}));

const initial: LibraryFilters = {
  search: "",
  mealType: null,
  dishType: null,
  foodType: null,
  isFit: false,
  category: null,
  maxMinutes: null,
};

function renderFilters(overrides: Partial<LibraryFilters> = {}) {
  render(
    <NextIntlClientProvider locale="es" messages={es}>
      <RecipeBookFilters initial={{ ...initial, ...overrides }} />
    </NextIntlClientProvider>,
  );
}

describe("RecipeBookFilters", () => {
  beforeEach(() => {
    mocks.push.mockReset();
  });

  it("abre la ruta de la categoría al elegir su portada", async () => {
    renderFilters();

    await userEvent.click(screen.getByRole("button", { name: /Arroces/ }));

    expect(mocks.push).toHaveBeenCalledWith("/recetario/rice");
  });

  it("filtra por momento del día en la URL", async () => {
    renderFilters();

    await userEvent.click(
      screen.getByRole("button", { name: "Momento del día" }),
    );
    await userEvent.click(screen.getByRole("button", { name: "Almuerzo" }));

    expect(mocks.push).toHaveBeenCalledWith("/recetario?meal=lunch");
  });

  it("filtra por tipo de comida en la URL", async () => {
    renderFilters();

    await userEvent.click(
      screen.getByRole("button", { name: "Tipo de comida" }),
    );
    await userEvent.click(screen.getByRole("button", { name: "Dulce" }));

    expect(mocks.push).toHaveBeenCalledWith("/recetario?food=sweet");
  });

  it("filtra por recetas fit en la URL", async () => {
    renderFilters();

    await userEvent.click(screen.getByRole("button", { name: "Recetas fit" }));

    expect(mocks.push).toHaveBeenCalledWith("/recetario?fit=1");
  });

  it("oculta las opciones hasta desplegar su grupo", () => {
    renderFilters();

    expect(
      screen.queryByRole("button", { name: "Almuerzo" }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Dulce" }),
    ).not.toBeInTheDocument();
  });

  it("busca una receta al enviar el formulario", async () => {
    renderFilters();

    await userEvent.type(screen.getByLabelText("Buscar"), "paella");
    fireEvent.submit(screen.getByRole("search"));

    expect(mocks.push).toHaveBeenCalledWith("/recetario?q=paella");
  });

  it("mantiene la categoría seleccionable si falta la portada", async () => {
    renderFilters();

    const cover = screen.getByAltText("Portada de Arroces");
    fireEvent.error(cover);

    const category = screen.getByRole("button", { name: /Arroces/ });
    expect(category).toBeVisible();

    await userEvent.click(category);

    expect(mocks.push).toHaveBeenCalledWith("/recetario/rice");
  });
});
