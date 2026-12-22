import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { NextIntlClientProvider } from "next-intl";
import { describe, expect, it, vi } from "vitest";
import es from "@/messages/es.json";
import { WeekPlanner } from "@/components/meal-planner/week-planner";
import type {
  MealPlanResult,
  PickerSearchResult,
  PlanDay,
  PlannerActions,
  PlannerText,
} from "@/lib/meal-planner/types";
import { emptyWeek } from "@/lib/meal-planner/queries";
import type { RecipeSummary } from "@/lib/recipes/queries";

function recipe(id: string, title: string): RecipeSummary {
  return {
    id,
    title,
    prepMinutes: 5,
    cookMinutes: 10,
    waitMinutes: null,
    servings: 2,
    servingsEstimated: false,
    difficulty: "easy",
    mealType: "dinner",
    dishType: "quick",
    foodType: null,
    isFit: false,
    category: "eggs",
    cookingMethod: null,
    mainIngredient: null,
    tags: [],
    equipment: [],
    sourceUrl: null,
    sourceKind: "text",
    coverFrame: null,
    coverUrl: null,
    coverCredit: null,
    createdAt: "2026-11-10T10:00:00.000Z",
  };
}

const text: PlannerText = {
  title: "Plan de la semana",
  weekLabel: "Semana del 16 nov 2026",
  previousWeek: "Semana anterior",
  nextWeek: "Semana siguiente",
  currentWeek: "Semana actual",
  today: "Hoy",
  emptySlot: "Sin recetas",
  minutes: (count) => `${count} min`,
  addToSlot: (meal, day) => `Añadir receta a ${meal} del ${day}`,
  removeRecipe: (title) => `Quitar ${title} del plan`,
  mealLabels: {
    breakfast: "Desayuno",
    lunch: "Almuerzo",
    dinner: "Cena",
    snack: "Tentempié",
  },
};

function week(): PlanDay[] {
  const days = emptyWeek("2026-11-16");
  const tuesday = days.find((day) => day.date === "2026-11-17");
  const lunch = tuesday?.slots.find((slot) => slot.meal === "lunch");

  lunch?.entries.push(
    {
      id: "e1",
      date: "2026-11-17",
      meal: "lunch",
      recipe: recipe("r1", "Guiso de cuchara"),
    },
    {
      id: "e2",
      date: "2026-11-17",
      meal: "lunch",
      recipe: recipe("r2", "Ensalada rápida"),
    },
  );

  return days;
}

function actions(): PlannerActions {
  return {
    search: vi.fn(async (): Promise<PickerSearchResult> => ({
      ok: true,
      recipes: [],
    })),
    assign: vi.fn(async (): Promise<MealPlanResult> => ({ ok: true })),
    remove: vi.fn(async (): Promise<MealPlanResult> => ({ ok: true })),
  };
}

function renderPlanner(plannerActions: PlannerActions = actions()) {
  render(
    <NextIntlClientProvider locale="es" messages={es}>
      <WeekPlanner
        actions={plannerActions}
        days={week()}
        locale="es"
        monday="2026-11-16"
        text={text}
        today="2026-11-17"
      />
    </NextIntlClientProvider>,
  );

  return plannerActions;
}

describe("rejilla semanal", () => {
  it("muestra los siete días y marca el de hoy", () => {
    renderPlanner();

    expect(screen.getAllByRole("heading", { level: 3 })).toHaveLength(7);
    expect(screen.getByRole("heading", { name: /lunes, 16 nov/i })).toBeVisible();
    expect(
      screen.getByRole("heading", { name: /domingo, 22 nov/i }),
    ).toBeVisible();
    expect(screen.getByText("Hoy")).toBeVisible();
  });

  it("respeta el orden de las recetas dentro del hueco", () => {
    renderPlanner();

    const tuesday = screen.getByRole("region", { name: /martes, 17 nov/i });
    const links = within(tuesday).getAllByRole("link", {
      name: /Guiso de cuchara|Ensalada rápida/,
    });

    expect(links[0].textContent).toContain("Guiso de cuchara");
    expect(links[1].textContent).toContain("Ensalada rápida");
  });

  it("retira una receta del hueco con el botón accesible", async () => {
    const plannerActions = renderPlanner();

    await userEvent.click(
      screen.getByRole("button", { name: "Quitar Guiso de cuchara del plan" }),
    );

    expect(plannerActions.remove).toHaveBeenCalledWith({ entryId: "e1" });
  });

  it("expone el alta con el día y el hueco en el nombre accesible", () => {
    renderPlanner();

    expect(
      screen.getByRole("button", {
        name: "Añadir receta a Almuerzo del martes, 17 nov",
      }),
    ).toBeVisible();
  });

  it("muestra los huecos vacíos del resto de días", () => {
    renderPlanner();

    const monday = screen.getByRole("region", { name: /lunes, 16 nov/i });

    expect(within(monday).getAllByText("Sin recetas")).toHaveLength(4);
  });
});
