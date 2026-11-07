import { fireEvent, render, screen } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { beforeEach, describe, expect, it } from "vitest";
import es from "@/messages/es.json";
import { RecipeSteps } from "@/components/chef-modes/recipe-steps";
import { CHEF_MODE_STORAGE_KEY } from "@/lib/chef-modes/preference";
import type { StyledRecipe } from "@/lib/schemas/recipe";

const steps = [
  {
    id: "s1",
    instruction: "Calienta el caldo a 180 °C durante 20 minutos.",
    durationSeconds: 1200,
  },
  { id: "s2", instruction: "Sirve.", durationSeconds: null },
];

const styled: StyledRecipe = {
  mode: "bear",
  closing: "¡Servicio!",
  steps: [
    {
      speaker: "carmy",
      instruction: "Fuego alto: 180 °C y 20 minutos. No lo toques.",
    },
    { speaker: "richie", instruction: "Emplata y sirve." },
  ],
};

function renderSteps(
  props: Partial<Parameters<typeof RecipeSteps>[0]> = {},
) {
  return render(
    <NextIntlClientProvider locale="es" messages={es}>
      <RecipeSteps steps={steps} styled={styled} {...props} />
    </NextIntlClientProvider>,
  );
}

describe("RecipeSteps", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it("muestra personaje, narración y cierre con el modo activo", () => {
    window.localStorage.setItem(CHEF_MODE_STORAGE_KEY, "bear");
    renderSteps();

    expect(screen.getByText(/Carmy/)).toBeInTheDocument();
    expect(screen.getByText(/Richie/)).toBeInTheDocument();
    expect(
      screen.getByText("Fuego alto: 180 °C y 20 minutos. No lo toques."),
    ).toBeInTheDocument();
    expect(screen.getByText("¡Servicio!")).toBeInTheDocument();
    expect(
      screen.queryByText("Calienta el caldo a 180 °C durante 20 minutos."),
    ).not.toBeInTheDocument();
  });

  it("permite consultar el texto original de cada paso", () => {
    window.localStorage.setItem(CHEF_MODE_STORAGE_KEY, "bear");
    renderSteps();

    fireEvent.click(
      screen.getAllByRole("button", { name: "Ver original" })[0],
    );

    expect(
      screen.getByText("Calienta el caldo a 180 °C durante 20 minutos."),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Ocultar original" }),
    ).toBeInTheDocument();
  });

  it("vuelve a los pasos originales con el modo desactivado", () => {
    renderSteps();

    expect(
      screen.getByText("Calienta el caldo a 180 °C durante 20 minutos."),
    ).toBeInTheDocument();
    expect(screen.queryByText("Carmy")).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Ver original" }),
    ).not.toBeInTheDocument();
    expect(screen.queryByText("¡Servicio!")).not.toBeInTheDocument();
  });

  it("avisa si el modo está activo pero la receta no tiene narración", () => {
    window.localStorage.setItem(CHEF_MODE_STORAGE_KEY, "bear");
    renderSteps({ styled: null, showUnavailable: true });

    expect(
      screen.getByText(/La narración no está disponible/),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Calienta el caldo a 180 °C durante 20 minutos."),
    ).toBeInTheDocument();
  });
});
