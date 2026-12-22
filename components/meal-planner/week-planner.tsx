import { CaretLeft, CaretRight } from "@phosphor-icons/react/dist/ssr";
import Link from "next/link";
import { DayColumn } from "@/components/meal-planner/day-column";
import type {
  PlanDay,
  PlannerActions,
  PlannerText,
} from "@/lib/meal-planner/types";
import { shiftWeek } from "@/lib/meal-planner/week";

export function WeekPlanner({
  monday,
  days,
  today,
  locale,
  text,
  actions,
}: {
  monday: string;
  days: PlanDay[];
  today: string;
  locale: string;
  text: PlannerText;
  actions: PlannerActions;
}) {
  return (
    <section aria-labelledby="week-plan-title" className="mt-14">
      <header className="flex flex-wrap items-end justify-between gap-3 border-b border-line pb-3">
        <div className="min-w-0">
          <h2
            className="font-display text-3xl leading-tight tracking-[-0.02em] text-ink"
            id="week-plan-title"
          >
            {text.title}
          </h2>
          <p className="mt-1 font-mono text-[11px] uppercase tracking-[0.14em] text-ink-muted">
            {text.weekLabel}
          </p>
        </div>

        <nav className="flex items-center gap-2" aria-label={text.title}>
          <Link
            aria-label={text.previousWeek}
            className="grid size-11 place-items-center rounded-control border border-line text-ink transition-colors hover:bg-raised focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-canvas"
            href={`/?week=${shiftWeek(monday, -1)}`}
          >
            <CaretLeft aria-hidden="true" size={16} />
          </Link>
          <Link
            className="inline-flex h-11 items-center rounded-control border border-line px-4 text-sm text-ink transition-colors hover:bg-raised"
            href="/"
          >
            {text.currentWeek}
          </Link>
          <Link
            aria-label={text.nextWeek}
            className="grid size-11 place-items-center rounded-control border border-line text-ink transition-colors hover:bg-raised focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-canvas"
            href={`/?week=${shiftWeek(monday, 1)}`}
          >
            <CaretRight aria-hidden="true" size={16} />
          </Link>
        </nav>
      </header>

      <div className="mt-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-7">
        {days.map((day) => (
          <DayColumn
            actions={actions}
            day={day}
            key={day.date}
            locale={locale}
            text={text}
            today={today}
          />
        ))}
      </div>
    </section>
  );
}
