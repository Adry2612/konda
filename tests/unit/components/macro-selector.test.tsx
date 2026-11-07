import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { NextIntlClientProvider } from "next-intl";
import { beforeEach, describe, expect, it } from "vitest";
import es from "@/messages/es.json";
import { MacroSelector } from "@/components/recipe/macro-selector";
import type { RecipeMacros } from "@/lib/schemas/recipe";

const macros: RecipeMacros = {
  kcal: 120,
  protein: 6,
  carbs: 10,
  fat: 4,
  estimated: true,
  basis: "per100g",
  totalGrams: 1200,
};

function renderSelector(
  value: RecipeMacros = macros,
  servings: number | null = 4,
) {
  return render(
    <NextIntlClientProvider locale="es" messages={es}>
      <MacroSelector macros={value} servings={servings} />
    </NextIntlClientProvider>,
  );
}

async function openSelector() {
  await userEvent.click(
    screen.getByRole("button", { name: "Información adicional" }),
  );
}

describe("MacroSelector", () => {
  beforeEach(() => {
    window.sessionStorage.clear();
  });

  it("muestra los macros con nombres completos sin desplegar", () => {
    renderSelector();

    expect(screen.getByText("Información nutricional")).toBeInTheDocument();
    expect(screen.getByText("Calorías")).toBeInTheDocument();
    expect(screen.getByText("Proteínas")).toBeInTheDocument();
    expect(screen.getByText("Carbohidratos")).toBeInTheDocument();
    expect(screen.getByText("Grasas")).toBeInTheDocument();
    expect(screen.getByText("120 kcal")).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Por 100 g" }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByText("Peso total estimado: 1200 g"),
    ).not.toBeInTheDocument();
  });

  it("muestra la información adicional al abrir el desplegable", async () => {
    renderSelector();
    await openSelector();

    expect(screen.getByText("Peso total estimado: 1200 g")).toBeInTheDocument();
    expect(screen.getByText("Valores por 100 g del plato.")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Por 100 g" }),
    ).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("button", { name: "Por ración" })).toBeEnabled();
    expect(screen.getByRole("button", { name: "Total" })).toBeEnabled();
  });

  it("recalcula el total al cambiar de base y recuerda la elección", async () => {
    renderSelector();
    await openSelector();

    await userEvent.click(screen.getByRole("button", { name: "Total" }));

    expect(screen.getByText("1440 kcal")).toBeInTheDocument();
    expect(screen.getByText("Valores del plato completo.")).toBeInTheDocument();
    expect(window.sessionStorage.getItem("konda:macro-view")).toBe("total");
  });

  it("recalcula la ración con los comensales", async () => {
    renderSelector();
    await openSelector();

    await userEvent.click(screen.getByRole("button", { name: "Por ración" }));

    expect(screen.getByText("360 kcal")).toBeInTheDocument();
    expect(screen.getByText("18 g")).toBeInTheDocument();
  });

  it("desactiva las bases sin datos y explica por qué", async () => {
    renderSelector({ ...macros, totalGrams: null }, 4);
    await openSelector();

    expect(screen.getByRole("button", { name: "Total" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Total" })).toHaveAttribute(
      "title",
      "Falta el peso total estimado.",
    );
    expect(screen.getByRole("button", { name: "Por ración" })).toBeDisabled();
  });

  it("desactiva la ración sin comensales", async () => {
    renderSelector(macros, null);
    await openSelector();

    expect(screen.getByRole("button", { name: "Total" })).toBeEnabled();
    expect(screen.getByRole("button", { name: "Por ración" })).toBeDisabled();
  });

  it("muestra los macros antiguos como valores originales sin selector", async () => {
    renderSelector({ ...macros, basis: "legacy" });
    expect(screen.getByText("Valores originales")).toBeInTheDocument();
    expect(screen.getByText("120 kcal")).toBeInTheDocument();

    await openSelector();

    expect(
      screen.queryByRole("button", { name: "Por 100 g" }),
    ).not.toBeInTheDocument();
  });
});
