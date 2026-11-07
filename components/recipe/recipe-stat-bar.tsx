"use client";

import { useSyncExternalStore, useState, type ReactNode } from "react";
import { useTranslations } from "next-intl";
import {
  chefDifficultyKey,
  isChefDifficulty,
} from "@/lib/chef-modes/catalog";
import {
  getChefModeSnapshot,
  subscribeChefMode,
} from "@/lib/chef-modes/preference";
import { formatMinutes, splitMinutes } from "@/lib/recipes/time";
import { cn } from "@/lib/cn";

export type RecipeStatBarProps = {
  activeMinutes: number | null;
  prepMinutes: number | null;
  cookMinutes: number | null;
  waitMinutes: number | null;
  difficulty: string;
  /** Si la receta tiene narración, muestra la dificultad temática del modo. */
  hasNarration?: boolean;
  /** Control de raciones: el selector del detalle o el campo editable de la revisión. */
  servingsControl: ReactNode;
  servingsNote?: ReactNode;
  className?: string;
};

/**
 * Barra de tiempo activo, raciones y dificultad. La usan el detalle y la
 * revisión para que ambas pantallas se lean igual.
 */
export function RecipeStatBar({
  activeMinutes,
  prepMinutes,
  cookMinutes,
  waitMinutes,
  difficulty,
  hasNarration = false,
  servingsControl,
  servingsNote,
  className,
}: RecipeStatBarProps) {
  const t = useTranslations("recipe");
  const tChef = useTranslations("chefModes");
  const chefMode = useSyncExternalStore(
    subscribeChefMode,
    getChefModeSnapshot,
    () => null,
  );
  const [open, setOpen] = useState(false);
  const hasBreakdown =
    prepMinutes !== null || cookMinutes !== null || waitMinutes !== null;
  const active = splitMinutes(activeMinutes);
  const servingsLabelClass =
    "mt-1 font-mono text-[10px] uppercase tracking-[0.14em] text-ink-muted";

  return (
    <div className={cn("mt-8 border-y border-line", className)}>
      <div className="grid grid-cols-3 divide-x divide-line">
        <div className="px-2 py-4 sm:px-3">
          {hasBreakdown ? (
            <button
              aria-controls="time-breakdown"
              aria-expanded={open}
              className="block text-left"
              onClick={() => setOpen((current) => !current)}
              type="button"
            >
              <span className="font-display text-2xl tabular-nums tracking-[-0.02em] text-ink sm:text-3xl">
                {active.value}
              </span>
              {active.unit ? (
                <span
                  className={cn(
                    "text-xs text-ink-muted",
                    active.value.includes("h") ? undefined : "ml-1",
                  )}
                >
                  {active.unit}
                </span>
              ) : null}
              <span className="mt-1 flex items-center gap-1 font-mono text-[10px] uppercase tracking-[0.14em] text-ink-muted">
                {t("activeLabel")}
                <span aria-hidden="true">{open ? "⌃" : "⌄"}</span>
              </span>
            </button>
          ) : (
            <div>
              <span className="font-display text-2xl text-ink sm:text-3xl">
                —
              </span>
              <span className="mt-1 block font-mono text-[10px] uppercase tracking-[0.14em] text-ink-muted">
                {t("activeLabel")}
              </span>
            </div>
          )}
        </div>

        <div className="px-2 py-4 text-center sm:px-3">
          {servingsControl}
          <p className={servingsLabelClass}>{t("portions")}</p>
          {servingsNote}
        </div>

        <div className="px-2 py-4 text-right sm:px-3">
          <p className="font-display text-2xl tracking-[-0.02em] text-ink sm:text-3xl">
            {t(`difficulty.${difficulty}`)}
          </p>
          {chefMode === "bear" &&
          hasNarration &&
          isChefDifficulty(difficulty) ? (
            <p className="mt-1 font-mono text-[10px] uppercase tracking-[0.14em] text-accent-ink">
              {tChef(chefDifficultyKey("bear", difficulty))}
            </p>
          ) : null}
          <p className={servingsLabelClass}>{t("difficultyLabel")}</p>
        </div>
      </div>

      {open && hasBreakdown ? (
        <div
          className="flex flex-wrap gap-x-3 gap-y-1 border-t border-line px-3 py-2 font-mono text-[11px] text-ink-muted"
          id="time-breakdown"
        >
          {prepMinutes !== null ? (
            <span>{t("prepShort", { duration: formatMinutes(prepMinutes) })}</span>
          ) : null}
          {cookMinutes !== null ? (
            <span>{t("cookShort", { duration: formatMinutes(cookMinutes) })}</span>
          ) : null}
          {waitMinutes !== null ? (
            <span>{t("waitShort", { duration: formatMinutes(waitMinutes) })}</span>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
