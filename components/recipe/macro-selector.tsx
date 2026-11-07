"use client";

import { useState, useSyncExternalStore } from "react";
import { useTranslations } from "next-intl";
import { Badge } from "@/components/ui/badge";
import {
  MACRO_VIEWS,
  availableMacroViews,
  macrosFor,
  type MacroView,
} from "@/lib/recipes/macros";
import type { RecipeMacros } from "@/lib/schemas/recipe";
import { cn } from "@/lib/cn";

const STORAGE_KEY = "konda:macro-view";
const CHANGE_EVENT = "konda:macro-view-change";

function isMacroView(value: string | null): value is MacroView {
  return value !== null && (MACRO_VIEWS as readonly string[]).includes(value);
}

function subscribeToView(onChange: () => void): () => void {
  window.addEventListener(CHANGE_EVENT, onChange);
  window.addEventListener("storage", onChange);

  return () => {
    window.removeEventListener(CHANGE_EVENT, onChange);
    window.removeEventListener("storage", onChange);
  };
}

function readStoredView(): MacroView | null {
  try {
    const stored = window.sessionStorage.getItem(STORAGE_KEY);
    return isMacroView(stored) ? stored : null;
  } catch {
    return null;
  }
}

const serverView = () => null;

function formatValue(value: number | null, unit: string): string {
  return value === null ? "—" : `${value}${unit}`;
}

export function MacroSelector({
  macros,
  servings,
  className,
}: {
  macros: RecipeMacros;
  servings: number | null;
  className?: string;
}) {
  const t = useTranslations("recipe");
  const tMacros = useTranslations("macros");
  const [open, setOpen] = useState(false);
  const stored = useSyncExternalStore(
    subscribeToView,
    readStoredView,
    serverView,
  );
  const available = availableMacroViews(macros, servings);
  const view = stored && available[stored] ? stored : "per100g";

  function choose(next: MacroView) {
    try {
      window.sessionStorage.setItem(STORAGE_KEY, next);
    } catch {
      // Sin persistencia la elección sigue funcionando en esta página.
    }

    window.dispatchEvent(new Event(CHANGE_EVENT));
  }

  const values = macrosFor(macros, servings, view);
  const legacy = macros.basis !== "per100g";

  return (
    <div
      className={cn("rounded-card border border-line bg-surface p-5", className)}
    >
      <div className="flex flex-wrap items-center gap-2">
        <h2 className="font-mono text-[11px] uppercase tracking-[0.18em] text-ink-muted">
          {t("macros")}
        </h2>
        <Badge tone="amber">
          {legacy ? t("macroLegacy") : t("estimated")}
        </Badge>
      </div>

      <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 font-mono text-xs text-ink">
        <div className="flex items-baseline justify-between gap-2">
          <dt>{tMacros("kcal")}</dt>
          <dd>{formatValue(values?.kcal ?? null, " kcal")}</dd>
        </div>
        <div className="flex items-baseline justify-between gap-2">
          <dt>{tMacros("protein")}</dt>
          <dd>{formatValue(values?.protein ?? null, " g")}</dd>
        </div>
        <div className="flex items-baseline justify-between gap-2">
          <dt>{tMacros("carbs")}</dt>
          <dd>{formatValue(values?.carbs ?? null, " g")}</dd>
        </div>
        <div className="flex items-baseline justify-between gap-2">
          <dt>{tMacros("fat")}</dt>
          <dd>{formatValue(values?.fat ?? null, " g")}</dd>
        </div>
      </dl>

      <button
        aria-controls="macro-details"
        aria-expanded={open}
        className="mt-4 flex items-center gap-1 font-mono text-[10px] uppercase tracking-[0.14em] text-ink-muted transition-colors hover:text-ink"
        onClick={() => setOpen((current) => !current)}
        type="button"
      >
        {t("macroDetails")}
        <span aria-hidden="true">{open ? "⌃" : "⌄"}</span>
      </button>

      {open ? (
        <div
          className="mt-3 space-y-2 border-t border-line pt-3"
          id="macro-details"
        >
          {legacy ? (
            <p className="text-xs text-ink-muted">{t("macroLegacyNote")}</p>
          ) : (
            <div
              aria-label={t("macroViewLabel")}
              className="flex flex-wrap gap-1"
              role="group"
            >
              {MACRO_VIEWS.map((option) => {
                const enabled = available[option];

                return (
                  <button
                    aria-pressed={view === option}
                    className={cn(
                      "rounded-control border px-2.5 py-1 text-xs transition-colors",
                      view === option
                        ? "border-ink bg-raised text-ink"
                        : "border-line text-ink-muted hover:text-ink",
                      enabled ? null : "cursor-not-allowed opacity-50",
                    )}
                    disabled={!enabled}
                    key={option}
                    onClick={() => choose(option)}
                    title={
                      enabled ? undefined : t(`macroUnavailable.${option}`)
                    }
                    type="button"
                  >
                    {t(`macroView.${option}`)}
                  </button>
                );
              })}
            </div>
          )}

          {macros.totalGrams !== null ? (
            <p className="text-xs text-ink-muted">
              {t("totalWeight", { grams: macros.totalGrams })}
            </p>
          ) : null}

          {!legacy ? (
            <p className="text-xs text-ink-muted">
              {t(`macroBasis.${view}`)}
            </p>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
