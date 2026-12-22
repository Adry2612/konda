import { getLocale, getTranslations } from "next-intl/server";
import Link from "next/link";
import { RecipeCard } from "@/components/library/recipe-card";
import { WeekPlanner } from "@/components/meal-planner/week-planner";
import { getWeekPlan, hasPlanForDate } from "@/lib/meal-planner/queries";
import type {
  PlannerActions,
  PlannerText,
} from "@/lib/meal-planner/types";
import {
  formatDayLabel,
  formatWeekStart,
  mondayOf,
  parseWeekParam,
  todayInAppZone,
} from "@/lib/meal-planner/week";
import { listRecentRecipes } from "@/lib/recipes/queries";
import {
  assignRecipeToSlot,
  removeRecipeFromSlot,
  searchRecipesForPicker,
} from "./meal-plan-actions";

type HomeSearchParams = Promise<
  Record<string, string | string[] | undefined>
>;

const plannerActions: PlannerActions = {
  search: searchRecipesForPicker,
  assign: assignRecipeToSlot,
  remove: removeRecipeFromSlot,
};

export default async function HomePage({
  searchParams,
}: {
  searchParams: HomeSearchParams;
}) {
  const params = await searchParams;
  const now = new Date();
  const today = todayInAppZone(now);
  const monday = parseWeekParam(params.week, now);
  const [days, t, tLibrary, tPlanner, locale] = await Promise.all([
    getWeekPlan(monday),
    getTranslations("home"),
    getTranslations("library"),
    getTranslations("mealPlanner"),
    getLocale(),
  ]);
  // El bloque de hoy no depende de la semana que se esté explorando.
  const currentWeek =
    monday === mondayOf(today) ? days : await getWeekPlan(mondayOf(today));
  const todayDay = currentWeek.find((day) => day.date === today);
  const plannedForToday = hasPlanForDate(currentWeek, today);
  const recent = plannedForToday ? [] : await listRecentRecipes(6);
  const todaySlots = (todayDay?.slots ?? []).filter(
    (slot) => slot.entries.length > 0,
  );
  const plannerText: PlannerText = {
    title: tPlanner("title"),
    weekLabel: tPlanner("weekOf", {
      date: formatWeekStart(monday, locale),
    }),
    previousWeek: tPlanner("previousWeek"),
    nextWeek: tPlanner("nextWeek"),
    currentWeek: tPlanner("currentWeek"),
    today: tPlanner("today"),
    emptySlot: tPlanner("emptySlot"),
    minutes: (count) => tPlanner("minutes", { count }),
    addToSlot: (meal, day) => tPlanner("addToSlot", { meal, day }),
    removeRecipe: (title) => tPlanner("removeRecipe", { title }),
    mealLabels: {
      breakfast: tLibrary("meal.breakfast"),
      lunch: tLibrary("meal.lunch"),
      dinner: tLibrary("meal.dinner"),
      snack: tLibrary("meal.snack"),
    },
  };

  return (
    <div className="mx-auto w-full max-w-5xl px-6 py-12">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-ink-muted">
            {t("eyebrow")}
          </p>
          <h1 className="mt-3 font-display text-5xl leading-[1.05] tracking-[-0.03em] text-ink">
            {t("title")}
          </h1>
          <p className="mt-4 max-w-xl text-sm leading-relaxed text-ink-muted">
            {t("subtitle")}
          </p>
        </div>

        <Link
          className="inline-flex h-11 items-center rounded-control bg-ink px-5 text-sm font-medium text-canvas"
          href="/recipes/new"
        >
          {t("newRecipe")}
        </Link>
      </header>

      <section aria-labelledby="today-title" className="mt-10">
        <div className="flex flex-wrap items-baseline justify-between gap-3 border-b border-line pb-3">
          <h2
            className="font-display text-3xl leading-tight tracking-[-0.02em] text-ink"
            id="today-title"
          >
            {t("todayTitle")}
          </h2>
          <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-ink-muted">
            {formatDayLabel(today, locale)}
          </p>
        </div>

        {plannedForToday ? (
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {todaySlots.map((slot) => (
              <div
                className="min-w-0 rounded-card border border-line bg-surface p-4"
                key={slot.meal}
              >
                <h3 className="font-mono text-[10px] uppercase tracking-[0.14em] text-ink-muted">
                  {tLibrary(`meal.${slot.meal}`)}
                </h3>
                <ul className="mt-2 space-y-1">
                  {slot.entries.map((entry) => (
                    <li className="min-w-0" key={entry.id}>
                      <Link
                        className="break-words text-sm text-ink underline-offset-4 hover:underline"
                        href={`/recipes/${entry.recipe.id}`}
                      >
                        {entry.recipe.title}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        ) : (
          <div className="mt-4">
            <h3 className="font-display text-2xl leading-tight tracking-[-0.02em] text-ink">
              {t("todayEmptyTitle")}
            </h3>
            <p className="mt-2 max-w-xl text-sm leading-relaxed text-ink-muted">
              {t("todayEmptyBody")}
            </p>

            {recent.length > 0 ? (
              <>
                <h4 className="mt-8 font-mono text-[11px] uppercase tracking-[0.14em] text-ink-muted">
                  {t("recentTitle")}
                </h4>
                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  {recent.map((recipe) => (
                    <RecipeCard key={recipe.id} recipe={recipe} />
                  ))}
                </div>
              </>
            ) : (
              <div className="mt-6 rounded-card border border-line bg-surface p-8">
                <h4 className="font-display text-2xl tracking-[-0.02em] text-ink">
                  {t("emptyTitle")}
                </h4>
                <p className="mt-3 max-w-md text-sm leading-relaxed text-ink-muted">
                  {t("emptyBody")}
                </p>
                <Link
                  className="mt-5 inline-flex h-10 items-center rounded-control bg-ink px-4 text-sm font-medium text-canvas"
                  href="/recipes/new"
                >
                  {t("newRecipe")}
                </Link>
              </div>
            )}
          </div>
        )}
      </section>

      <WeekPlanner
        actions={plannerActions}
        days={days}
        locale={locale}
        monday={monday}
        text={plannerText}
        today={today}
      />
    </div>
  );
}
