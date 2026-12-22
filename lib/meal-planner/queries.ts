import {
  toSummary,
  type DbRecipe,
} from "@/lib/recipes/queries";
import { createClient } from "@/lib/supabase/server";
import {
  MEAL_SLOTS,
  isMealSlot,
  type PlanDay,
  type PlanEntry,
  type PlanSlot,
} from "./types";
import { weekDays } from "./week";

type DbMealPlanEntry = {
  id: string;
  plan_date: string;
  meal: string;
  created_at: string;
  recipes: DbRecipe | DbRecipe[] | null;
};

function emptySlots(): PlanSlot[] {
  return MEAL_SLOTS.map((meal) => ({ meal, entries: [] }));
}

export function emptyWeek(mondayIso: string): PlanDay[] {
  return weekDays(mondayIso).map((date) => ({ date, slots: emptySlots() }));
}

/**
 * Lee la semana completa en una sola consulta. Si la migración no está
 * aplicada (o falla la lectura), devuelve la semana vacía para no tumbar
 * Inicio.
 */
export async function getWeekPlan(mondayIso: string): Promise<PlanDay[]> {
  const days = emptyWeek(mondayIso);
  const byDate = new Map(days.map((day) => [day.date, day]));
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("meal_plan_entries")
    .select("id, plan_date, meal, created_at, recipes(*)")
    .gte("plan_date", days[0].date)
    .lte("plan_date", days[6].date)
    .order("created_at", { ascending: true });

  if (error || !data) {
    if (error) {
      console.error(`[meal-planner] no se pudo leer el plan: ${error.message}`);
    }

    return days;
  }

  for (const row of data as unknown as DbMealPlanEntry[]) {
    const date = String(row.plan_date).slice(0, 10);
    const day = byDate.get(date);
    const recipeRow = Array.isArray(row.recipes)
      ? row.recipes[0]
      : row.recipes;

    if (!day || !isMealSlot(row.meal) || !recipeRow) {
      continue;
    }

    const slot = day.slots.find((candidate) => candidate.meal === row.meal);

    if (!slot) {
      continue;
    }

    slot.entries.push({
      id: row.id,
      date,
      meal: row.meal,
      recipe: toSummary(recipeRow),
    });
  }

  return days;
}

export function entriesForDate(
  plan: PlanDay[],
  date: string,
): PlanEntry[] {
  const day = plan.find((candidate) => candidate.date === date);

  return day ? day.slots.flatMap((slot) => slot.entries) : [];
}

export function hasPlanForDate(plan: PlanDay[], date: string): boolean {
  return entriesForDate(plan, date).length > 0;
}
