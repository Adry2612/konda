"use client";

import { Plus, X } from "@phosphor-icons/react";
import { useTranslations } from "next-intl";
import {
  useRef,
  useState,
  useTransition,
  type FormEvent,
  type MouseEvent,
} from "react";
import { Button } from "@/components/ui/button";
import type {
  MealPlanError,
  MealSlot as MealSlotValue,
  PickerRecipe,
  PlannerActions,
} from "@/lib/meal-planner/types";

export function RecipePicker({
  date,
  meal,
  dayLabel,
  mealLabel,
  actions,
}: {
  date: string;
  meal: MealSlotValue;
  dayLabel: string;
  mealLabel: string;
  actions: PlannerActions;
}) {
  const t = useTranslations("mealPlanner");
  const dialogRef = useRef<HTMLDialogElement>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<PickerRecipe[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const titleId = `picker-title-${date}-${meal}`;

  function message(code: MealPlanError): string {
    return t(`errors.${code}`);
  }

  function openDialog(event: MouseEvent<HTMLButtonElement>) {
    triggerRef.current = event.currentTarget;
    setQuery("");
    setResults(null);
    setError(null);
    setOpen(true);

    const dialog = dialogRef.current;

    if (!dialog) {
      return;
    }

    if (typeof dialog.showModal === "function") {
      dialog.showModal();
    } else {
      dialog.setAttribute("open", "");
    }

    inputRef.current?.focus();
  }

  function closeDialog() {
    setOpen(false);

    const dialog = dialogRef.current;

    if (!dialog) {
      return;
    }

    if (typeof dialog.close === "function") {
      dialog.close();
    } else {
      dialog.removeAttribute("open");
    }

    triggerRef.current?.focus();
  }

  function handleSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    startTransition(async () => {
      const result = await actions.search(query);

      if (!result.ok) {
        setError(message(result.error));
        return;
      }

      setResults(result.recipes);
    });
  }

  function handleChoose(recipe: PickerRecipe) {
    setError(null);

    startTransition(async () => {
      const result = await actions.assign({
        date,
        meal,
        recipeId: recipe.id,
      });

      if (!result.ok) {
        setError(message(result.error));
        return;
      }

      closeDialog();
    });
  }

  return (
    <>
      <Button
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label={t("addToSlot", { meal: mealLabel, day: dayLabel })}
        className="size-11 shrink-0 p-0"
        onClick={openDialog}
        size="sm"
        variant="ghost"
      >
        <Plus aria-hidden="true" size={16} />
      </Button>

      <dialog
        aria-labelledby={titleId}
        className="m-auto max-h-[85dvh] w-[calc(100%-2rem)] max-w-lg overflow-y-auto rounded-card border border-line bg-surface p-0 text-ink backdrop:bg-canvas/80 backdrop:backdrop-blur-sm"
        onClick={(event) => {
          if (event.target === event.currentTarget) {
            closeDialog();
          }
        }}
        onClose={() => setOpen(false)}
        onKeyDown={(event) => {
          if (event.key === "Escape") {
            event.preventDefault();
            closeDialog();
          }
        }}
        ref={dialogRef}
      >
        <div className="flex items-start justify-between gap-4 border-b border-line px-5 py-4">
          <div className="min-w-0">
            <h2
              className="font-display text-2xl leading-tight tracking-[-0.02em] text-ink"
              id={titleId}
            >
              {t("pickerTitle")}
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-ink-muted">
              {t("pickerHint")}
            </p>
          </div>
          <button
            aria-label={t("close")}
            className="grid size-11 shrink-0 place-items-center rounded-control text-ink-muted transition-colors hover:bg-raised hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-surface"
            onClick={closeDialog}
            type="button"
          >
            <X aria-hidden="true" size={18} />
          </button>
        </div>

        <div className="space-y-4 px-5 py-5">
          <form className="flex items-end gap-2" onSubmit={handleSearch}>
            <div className="min-w-0 flex-1 space-y-1.5">
              <label
                className="block font-mono text-[11px] uppercase tracking-[0.14em] text-ink-muted"
                htmlFor={`picker-search-${date}-${meal}`}
              >
                {t("pickerAction")}
              </label>
              <input
                autoComplete="off"
                className="h-11 w-full rounded-control border border-line bg-canvas px-3 text-sm text-ink placeholder:text-ink-muted/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-surface"
                id={`picker-search-${date}-${meal}`}
                onChange={(event) => setQuery(event.target.value)}
                placeholder={t("pickerPlaceholder")}
                ref={inputRef}
                type="search"
                value={query}
              />
            </div>
            <Button disabled={pending} type="submit" variant="secondary">
              {t("pickerAction")}
            </Button>
          </form>

          {error ? (
            <p className="text-sm text-accent-ink" role="alert">
              {error}
            </p>
          ) : null}

          {results === null ? null : results.length === 0 ? (
            <p className="text-sm text-ink-muted">{t("pickerEmpty")}</p>
          ) : (
            <ul className="space-y-2">
              {results.map((recipe) => (
                <li key={recipe.id}>
                  <button
                    className="flex min-h-11 w-full items-center justify-between gap-3 rounded-control border border-line px-3 py-2 text-left text-sm text-ink transition-colors hover:bg-raised focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-surface disabled:opacity-40"
                    disabled={pending}
                    onClick={() => handleChoose(recipe)}
                    type="button"
                  >
                    <span className="min-w-0 break-words">{recipe.title}</span>
                    {recipe.minutes !== null ? (
                      <span className="shrink-0 font-mono text-xs text-ink-muted">
                        {t("minutes", { count: recipe.minutes })}
                      </span>
                    ) : null}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </dialog>
    </>
  );
}
