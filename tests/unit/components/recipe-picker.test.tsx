import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { NextIntlClientProvider } from "next-intl";
import { describe, expect, it, vi } from "vitest";
import es from "@/messages/es.json";
import { RecipePicker } from "@/components/meal-planner/recipe-picker";
import type {
  MealPlanResult,
  PickerRecipe,
  PickerSearchResult,
  PlannerActions,
} from "@/lib/meal-planner/types";

const tortilla: PickerRecipe = {
  id: "11111111-1111-4111-8111-111111111111",
  title: "Tortilla de patatas",
  mealType: "dinner",
  minutes: 25,
};

function actions(overrides: Partial<PlannerActions> = {}): PlannerActions {
  return {
    search: vi.fn(async (): Promise<PickerSearchResult> => ({
      ok: true,
      recipes: [tortilla],
    })),
    assign: vi.fn(async (): Promise<MealPlanResult> => ({ ok: true })),
    remove: vi.fn(async (): Promise<MealPlanResult> => ({ ok: true })),
    ...overrides,
  };
}

function renderPicker(plannerActions: PlannerActions) {
  render(
    <NextIntlClientProvider locale="es" messages={es}>
      <RecipePicker
        actions={plannerActions}
        date="2026-11-17"
        dayLabel="martes, 17 nov"
        meal="lunch"
        mealLabel="Almuerzo"
      />
    </NextIntlClientProvider>,
  );
}

function dialog(): HTMLDialogElement {
  const element = document.querySelector("dialog");

  if (!element) {
    throw new Error("No se encontró el diálogo");
  }

  return element;
}

describe("selector de receta del plan", () => {
  it("busca y asigna la receta elegida al hueco", async () => {
    const plannerActions = actions();
    renderPicker(plannerActions);

    await userEvent.click(
      screen.getByRole("button", {
        name: "Añadir receta a Almuerzo del martes, 17 nov",
      }),
    );
    expect(dialog()).toHaveAttribute("open");

    await userEvent.type(screen.getByLabelText("Buscar"), "tortilla");
    await userEvent.click(screen.getByRole("button", { name: "Buscar" }));

    const choice = await screen.findByRole("button", {
      name: /Tortilla de patatas/,
    });
    await userEvent.click(choice);

    expect(plannerActions.search).toHaveBeenCalledWith("tortilla");
    expect(plannerActions.assign).toHaveBeenCalledWith({
      date: "2026-11-17",
      meal: "lunch",
      recipeId: tortilla.id,
    });
    await waitFor(() => expect(dialog()).not.toHaveAttribute("open"));
  });

  it("muestra el error de guardado y mantiene el diálogo abierto", async () => {
    const plannerActions = actions({
      assign: vi.fn(async () => ({ ok: false as const, error: "save_failed" as const })),
    });
    renderPicker(plannerActions);

    await userEvent.click(
      screen.getByRole("button", { name: /Añadir receta a Almuerzo/ }),
    );
    await userEvent.click(screen.getByRole("button", { name: "Buscar" }));
    await userEvent.click(
      await screen.findByRole("button", { name: /Tortilla de patatas/ }),
    );

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "No se pudo guardar el plan. Vuelve a intentarlo.",
    );
    expect(dialog()).toHaveAttribute("open");
  });

  it("cierra con Escape y devuelve el foco al disparador", async () => {
    renderPicker(actions());

    const trigger = screen.getByRole("button", {
      name: /Añadir receta a Almuerzo/,
    });
    await userEvent.click(trigger);
    expect(dialog()).toHaveAttribute("open");

    await userEvent.keyboard("{Escape}");

    await waitFor(() => expect(dialog()).not.toHaveAttribute("open"));
    expect(trigger).toHaveFocus();
  });

  it("anuncia cuando la búsqueda no tiene coincidencias", async () => {
    renderPicker(
      actions({
        search: vi.fn(async (): Promise<PickerSearchResult> => ({
          ok: true,
          recipes: [],
        })),
      }),
    );

    await userEvent.click(screen.getByRole("button", { name: /Añadir receta/ }));
    await userEvent.click(screen.getByRole("button", { name: "Buscar" }));

    expect(await screen.findByText("Ninguna receta coincide.")).toBeVisible();
  });

  it("muestra el error de sesión al buscar", async () => {
    renderPicker(
      actions({
        search: vi.fn(async () => ({
          ok: false as const,
          error: "unauthorized" as const,
        })),
      }),
    );

    await userEvent.click(screen.getByRole("button", { name: /Añadir receta/ }));
    await userEvent.click(screen.getByRole("button", { name: "Buscar" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Inicia sesión para planificar.",
    );
  });
});
