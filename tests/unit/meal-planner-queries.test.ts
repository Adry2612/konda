import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  from: vi.fn(),
}));

vi.mock("@/lib/supabase/server", () => ({
  createClient: async () => ({ from: mocks.from }),
}));

const { entriesForDate, getWeekPlan, hasPlanForDate } = await import(
  "@/lib/meal-planner/queries"
);

type Chain = {
  select: ReturnType<typeof vi.fn>;
  gte: ReturnType<typeof vi.fn>;
  lte: ReturnType<typeof vi.fn>;
  order: ReturnType<typeof vi.fn>;
};

function chain(result: { data: unknown; error: unknown }): Chain {
  const order = vi.fn(async () => result);
  const lte = vi.fn(() => ({ order }));
  const gte = vi.fn(() => ({ lte }));
  const select = vi.fn(() => ({ gte }));

  return { select, gte, lte, order };
}

function recipeRow(id = "r1", title = "Tortilla") {
  return {
    id,
    title,
    description: null,
    prep_minutes: 5,
    cook_minutes: 10,
    wait_minutes: null,
    servings: 2,
    servings_estimated: false,
    difficulty: "easy",
    meal_type: "dinner",
    dish_type: "quick",
    category: "eggs",
    cooking_method: null,
    main_ingredient: null,
    equipment: null,
    macros: null,
    tags: [],
    source_url: null,
    source_kind: "text",
    cover_frame: null,
    cover_path: null,
    cover_credit: null,
    styled: null,
    mise_en_place: null,
    tips: null,
    created_at: "2026-11-10T10:00:00.000Z",
  };
}

describe("lectura del plan semanal", () => {
  beforeEach(() => {
    mocks.from.mockReset();
  });

  it("devuelve siete días con los cuatro huecos aunque no haya entradas", async () => {
    const query = chain({ data: [], error: null });
    mocks.from.mockReturnValue(query);

    const plan = await getWeekPlan("2026-11-16");

    expect(plan).toHaveLength(7);
    expect(plan[0].date).toBe("2026-11-16");
    expect(plan[6].date).toBe("2026-11-22");
    expect(plan[0].slots.map((slot) => slot.meal)).toEqual([
      "breakfast",
      "lunch",
      "dinner",
      "snack",
    ]);
    expect(query.gte).toHaveBeenCalledWith("plan_date", "2026-11-16");
    expect(query.lte).toHaveBeenCalledWith("plan_date", "2026-11-22");
    expect(query.order).toHaveBeenCalledWith("created_at", {
      ascending: true,
    });
  });

  it("agrupa las entradas por fecha y hueco conservando el orden", async () => {
    const query = chain({
      data: [
        {
          id: "e1",
          plan_date: "2026-11-17",
          meal: "lunch",
          created_at: "2026-11-16T09:00:00.000Z",
          recipes: recipeRow("r1", "Guiso"),
        },
        {
          id: "e2",
          plan_date: "2026-11-17",
          meal: "lunch",
          created_at: "2026-11-16T10:00:00.000Z",
          recipes: recipeRow("r2", "Ensalada"),
        },
        {
          id: "e3",
          plan_date: "2026-11-18",
          meal: "dinner",
          created_at: "2026-11-16T11:00:00.000Z",
          recipes: recipeRow("r3", "Tortilla"),
        },
      ],
      error: null,
    });
    mocks.from.mockReturnValue(query);

    const plan = await getWeekPlan("2026-11-16");
    const tuesday = plan.find((day) => day.date === "2026-11-17");
    const lunch = tuesday?.slots.find((slot) => slot.meal === "lunch");

    expect(lunch?.entries.map((entry) => entry.recipe.title)).toEqual([
      "Guiso",
      "Ensalada",
    ]);
    expect(entriesForDate(plan, "2026-11-17")).toHaveLength(2);
    expect(hasPlanForDate(plan, "2026-11-17")).toBe(true);
    expect(hasPlanForDate(plan, "2026-11-19")).toBe(false);
  });

  it("ignora filas fuera de rango, huecos desconocidos o recetas ausentes", async () => {
    const query = chain({
      data: [
        {
          id: "e1",
          plan_date: "2026-12-01",
          meal: "lunch",
          created_at: "2026-11-16T09:00:00.000Z",
          recipes: recipeRow(),
        },
        {
          id: "e2",
          plan_date: "2026-11-17",
          meal: "brunch",
          created_at: "2026-11-16T09:00:00.000Z",
          recipes: recipeRow(),
        },
        {
          id: "e3",
          plan_date: "2026-11-17",
          meal: "lunch",
          created_at: "2026-11-16T09:00:00.000Z",
          recipes: null,
        },
      ],
      error: null,
    });
    mocks.from.mockReturnValue(query);

    const plan = await getWeekPlan("2026-11-16");

    expect(entriesForDate(plan, "2026-11-17")).toEqual([]);
  });

  it("devuelve la semana vacía si la migración no está aplicada", async () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => undefined);
    mocks.from.mockReturnValue(
      chain({
        data: null,
        error: { message: "relation does not exist" },
      }),
    );

    const plan = await getWeekPlan("2026-11-16");

    expect(plan).toHaveLength(7);
    expect(entriesForDate(plan, "2026-11-17")).toEqual([]);
    expect(spy).toHaveBeenCalled();
    spy.mockRestore();
  });
});
