"use client";

import { Trash } from "@phosphor-icons/react";
import { useTranslations } from "next-intl";
import { useState, useTransition } from "react";
import type {
  MealPlanError,
  PlannerActions,
} from "@/lib/meal-planner/types";

export function RemoveRecipeButton({
  entryId,
  title,
  actions,
}: {
  entryId: string;
  title: string;
  actions: PlannerActions;
}) {
  const t = useTranslations("mealPlanner");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function message(code: MealPlanError): string {
    return t(`errors.${code}`);
  }

  function handleRemove() {
    setError(null);

    startTransition(async () => {
      const result = await actions.remove({ entryId });

      if (!result.ok) {
        setError(message(result.error));
      }
    });
  }

  return (
    <span className="flex items-center gap-1">
      {error ? (
        <span className="text-xs text-accent-ink" role="alert">
          {error}
        </span>
      ) : null}
      <button
        aria-label={t("removeRecipe", { title })}
        className="grid size-11 shrink-0 place-items-center rounded-control text-ink-muted transition-colors hover:bg-raised hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-surface disabled:opacity-40"
        disabled={pending}
        onClick={handleRemove}
        type="button"
      >
        <Trash aria-hidden="true" size={15} />
      </button>
    </span>
  );
}
