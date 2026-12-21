import Link from "next/link";
import { RemoveRecipeButton } from "@/components/meal-planner/remove-recipe-button";
import { RecipePicker } from "@/components/meal-planner/recipe-picker";
import type {
  PlanSlot,
  PlannerActions,
  PlannerText,
} from "@/lib/meal-planner/types";
import { activeMinutes } from "@/lib/recipes/time";

export function MealSlot({
  date,
  slot,
  dayLabel,
  text,
  actions,
}: {
  date: string;
  slot: PlanSlot;
  dayLabel: string;
  text: PlannerText;
  actions: PlannerActions;
}) {
  const mealLabel = text.mealLabels[slot.meal];

  return (
    <div>
      <div className="flex min-w-0 items-center justify-between gap-1">
        <h4 className="min-w-0 font-mono text-[10px] uppercase tracking-[0.14em] text-ink-muted">
          {mealLabel}
        </h4>
        <RecipePicker
          actions={actions}
          date={date}
          dayLabel={dayLabel}
          meal={slot.meal}
          mealLabel={mealLabel}
        />
      </div>

      {slot.entries.length === 0 ? (
        <p className="text-xs leading-relaxed text-ink-muted">
          {text.emptySlot}
        </p>
      ) : (
        <ul className="space-y-1">
          {slot.entries.map((entry) => {
            const minutes = activeMinutes(entry.recipe);

            return (
              <li
                className="flex min-w-0 items-center justify-between gap-1"
                key={entry.id}
              >
                <Link
                  className="min-w-0 break-words text-sm text-ink underline-offset-4 hover:underline"
                  href={`/recipes/${entry.recipe.id}`}
                >
                  {entry.recipe.title}
                  {minutes !== null ? (
                    <span className="ml-1 font-mono text-[10px] text-ink-muted">
                      {text.minutes(minutes)}
                    </span>
                  ) : null}
                </Link>
                <RemoveRecipeButton
                  actions={actions}
                  entryId={entry.id}
                  title={entry.recipe.title}
                />
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
