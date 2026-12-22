import { MealSlot } from "@/components/meal-planner/meal-slot";
import { cn } from "@/lib/cn";
import type {
  PlanDay,
  PlannerActions,
  PlannerText,
} from "@/lib/meal-planner/types";
import { formatDayLabel, isToday } from "@/lib/meal-planner/week";

export function DayColumn({
  day,
  today,
  locale,
  text,
  actions,
}: {
  day: PlanDay;
  today: string;
  locale: string;
  text: PlannerText;
  actions: PlannerActions;
}) {
  const current = isToday(day.date, today);
  const dayLabel = formatDayLabel(day.date, locale);

  return (
    <section
      aria-labelledby={`day-${day.date}`}
      className={cn(
        "flex min-w-0 flex-col rounded-card border p-3",
        current ? "border-accent-ink bg-raised" : "border-line bg-surface",
      )}
    >
      <header className="flex min-w-0 items-baseline justify-between gap-2 border-b border-line pb-2">
        <h3
          className="min-w-0 break-words font-display text-lg leading-tight tracking-[-0.01em] capitalize text-ink"
          id={`day-${day.date}`}
        >
          {dayLabel}
        </h3>
        {current ? (
          <span className="shrink-0 rounded-full border border-accent-ink px-2 py-0.5 font-mono text-[9px] uppercase tracking-[0.12em] text-accent-ink">
            {text.today}
          </span>
        ) : null}
      </header>

      <ul className="mt-3 space-y-4">
        {day.slots.map((slot) => (
          <li key={slot.meal}>
            <MealSlot
              actions={actions}
              date={day.date}
              dayLabel={dayLabel}
              slot={slot}
              text={text}
            />
          </li>
        ))}
      </ul>
    </section>
  );
}
