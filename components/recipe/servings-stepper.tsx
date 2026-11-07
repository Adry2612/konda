"use client";

import { useTranslations } from "next-intl";
import { useServings } from "@/components/recipe/servings-provider";
import { cn } from "@/lib/cn";

export function ServingsStepper({ className }: { className?: string }) {
  const t = useTranslations("recipe");
  const { base, servings, setServings } = useServings();
  const disabled = base === null || servings === null;
  const canDecrease = base !== null && servings !== null && servings > 1;
  const canIncrease = base !== null && servings !== null && servings < 50;

  return (
    <div
      className={cn("flex items-center justify-center gap-2", className)}
      title={disabled ? t("noServingsHint") : undefined}
    >
      <button
        aria-label={t("decreaseServings")}
        className="grid size-11 place-items-center rounded-full border border-line text-lg text-ink transition-colors enabled:hover:bg-raised disabled:cursor-not-allowed disabled:opacity-40"
        disabled={!canDecrease}
        onClick={() => servings !== null && setServings(servings - 1)}
        type="button"
      >
        −
      </button>
      <span
        aria-live="polite"
        className="min-w-8 text-center font-display text-2xl tabular-nums text-ink"
      >
        {servings ?? "—"}
      </span>
      <button
        aria-label={t("increaseServings")}
        className="grid size-11 place-items-center rounded-full border border-line text-lg text-ink transition-colors enabled:hover:bg-raised disabled:cursor-not-allowed disabled:opacity-40"
        disabled={!canIncrease}
        onClick={() => servings !== null && setServings(servings + 1)}
        type="button"
      >
        +
      </button>
    </div>
  );
}
