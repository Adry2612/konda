import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { NextIntlClientProvider } from "next-intl";
import { beforeEach, describe, expect, it } from "vitest";
import es from "@/messages/es.json";
import { CookLink } from "@/components/recipe/cook-link";
import { RecipeStats } from "@/components/recipe/recipe-stats";
import { ScaledIngredients } from "@/components/recipe/scaled-ingredients";
import { ServingsProvider } from "@/components/recipe/servings-provider";

const ingredients = [
  {
    id: "i1",
    name: "Tomate",
    quantity: 100,
    unit: "g",
    note: null,
    firstStep: 1,
  },
  {
    id: "i2",
    name: "Huevo",
    quantity: 1,
    unit: "unidad",
    note: null,
    firstStep: null,
  },
];

function renderDetail(base: number | null = 2, initial?: number) {
  return render(
    <NextIntlClientProvider locale="es" messages={es}>
      <ServingsProvider base={base} initial={initial}>
        <RecipeStats
          activeMinutes={30}
          cookMinutes={20}
          difficulty="easy"
          prepMinutes={10}
          waitMinutes={null}
        />
        <ScaledIngredients ingredients={ingredients} />
        <CookLink id="r1" label="Iniciar Service Mode" />
      </ServingsProvider>
    </NextIntlClientProvider>,
  );
}

describe("ServingsProvider y barra de resumen", () => {
  beforeEach(() => {
    window.history.replaceState(null, "", "/recipes/r1");
  });

  it("aumenta raciones, escala cantidades y actualiza el enlace", async () => {
    renderDetail(2);

    expect(screen.getByText("100 g")).toBeInTheDocument();
    expect(screen.getByText("1 unidad")).toBeInTheDocument();

    await userEvent.click(
      screen.getByRole("button", { name: "Añadir una ración" }),
    );

    expect(screen.getByText("3")).toBeInTheDocument();
    expect(screen.getByText("150 g")).toBeInTheDocument();
    expect(screen.getByText("1 1/2 unidad")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Iniciar Service Mode" })).toHaveAttribute(
      "href",
      "/recipes/r1/cook?servings=3",
    );
    expect(window.location.search).toBe("?servings=3");
  });

  it("vuelve al original y limpia el parámetro de la URL", async () => {
    renderDetail(2);

    await userEvent.click(
      screen.getByRole("button", { name: "Añadir una ración" }),
    );
    await userEvent.click(
      screen.getByRole("button", { name: "Volver al original" }),
    );

    expect(screen.getByText("100 g")).toBeInTheDocument();
    expect(window.location.search).toBe("");
    expect(screen.getByRole("link", { name: "Iniciar Service Mode" })).toHaveAttribute(
      "href",
      "/recipes/r1/cook",
    );
  });

  it("desactiva los botones en los límites", async () => {
    renderDetail(1);

    expect(
      screen.getByRole("button", { name: "Quitar una ración" }),
    ).toBeDisabled();

    for (let index = 1; index < 50; index += 1) {
      await userEvent.click(
        screen.getByRole("button", { name: "Añadir una ración" }),
      );
    }

    expect(
      screen.getByRole("button", { name: "Añadir una ración" }),
    ).toBeDisabled();
  });

  it("muestra el selector desactivado cuando la receta no tiene raciones", () => {
    renderDetail(null);

    expect(
      screen.getByRole("button", { name: "Añadir una ración" }),
    ).toBeDisabled();
    expect(screen.getByText("Sin raciones")).toBeInTheDocument();
    expect(screen.queryByText("100 g")).toBeInTheDocument();
  });

  it("ignora las raciones de la URL si la receta no tiene base", () => {
    renderDetail(null, 5);

    expect(
      screen.getByRole("button", { name: "Añadir una ración" }),
    ).toBeDisabled();
    expect(
      screen.getByRole("button", { name: "Quitar una ración" }),
    ).toBeDisabled();
    expect(screen.getByText("100 g")).toBeInTheDocument();
    expect(
      screen.queryByText(/Cantidades ajustadas/),
    ).not.toBeInTheDocument();
  });

  it("despliega el desglose del tiempo sin ofrecer campos editables", async () => {
    renderDetail(2);

    expect(screen.queryByRole("spinbutton")).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: /Activo/ }));

    expect(screen.getByText("10 min de preparación")).toBeInTheDocument();
    expect(screen.getByText("20 min de cocción")).toBeInTheDocument();
  });
});
