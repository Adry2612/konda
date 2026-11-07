import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { NextIntlClientProvider } from "next-intl";
import { describe, expect, it, vi } from "vitest";
import es from "@/messages/es.json";
import { LibraryFiltersForm } from "@/components/library/library-filters";

const push = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push }),
  usePathname: () => "/",
}));

const initial = {
  search: "",
  mealType: null,
  dishType: null,
  category: null,
  maxMinutes: null,
};

describe("LibraryFiltersForm", () => {
  it("filtra por categoría actualizando la URL", async () => {
    render(
      <NextIntlClientProvider locale="es" messages={es}>
        <LibraryFiltersForm initial={initial} />
      </NextIntlClientProvider>,
    );

    await userEvent.selectOptions(
      screen.getByLabelText("Categoría"),
      "rice",
    );

    expect(push).toHaveBeenCalledWith("/?category=rice");
  });

  it("muestra un chip para limpiar la categoría activa", async () => {
    render(
      <NextIntlClientProvider locale="es" messages={es}>
        <LibraryFiltersForm initial={{ ...initial, category: "rice" }} />
      </NextIntlClientProvider>,
    );

    await userEvent.click(screen.getByRole("button", { name: "Arroces ×" }));

    expect(push).toHaveBeenCalledWith("/");
  });
});
