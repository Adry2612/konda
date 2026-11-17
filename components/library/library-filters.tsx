"use client";

import { FunnelSimple, X } from "@phosphor-icons/react";
import Image from "next/image";
import { useTranslations } from "next-intl";
import { usePathname, useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import { cn } from "@/lib/cn";
import {
  DISH_CATEGORIES,
  DISH_TYPES,
  MAX_MINUTES_OPTIONS,
  MEAL_TYPES,
  filtersToParams,
  type DishCategory,
  type DishType,
  type LibraryFilters,
  type MaxMinutes,
  type MealType,
} from "@/lib/recipes/filters";

const EMPTY_FILTERS: LibraryFilters = {
  search: "",
  mealType: null,
  dishType: null,
  category: null,
  maxMinutes: null,
};

function countActive(filters: LibraryFilters): number {
  let count = 0;

  if (filters.search) count += 1;
  if (filters.mealType) count += 1;
  if (filters.dishType) count += 1;
  if (filters.category) count += 1;
  if (filters.maxMinutes) count += 1;

  return count;
}

function categoryCover(category: DishCategory): string {
  return `/filter-covers/${category}.webp`;
}

export function LibraryFiltersForm({
  initial,
}: {
  initial: LibraryFilters;
}) {
  const t = useTranslations("library");
  const router = useRouter();
  const pathname = usePathname();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const committed = useRef(false);
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState(initial);
  const [failedCovers, setFailedCovers] = useState<Set<DishCategory>>(
    () => new Set(),
  );


  function openDialog() {
    const dialog = dialogRef.current;

    if (!dialog) {
      return;
    }

    setDraft(initial);
    setOpen(true);

    if (typeof dialog.showModal === "function") {
      dialog.showModal();
    } else {
      dialog.setAttribute("open", "");
    }
  }

  function closeDialog() {
    const dialog = dialogRef.current;

    if (!dialog) {
      return;
    }

    setOpen(false);

    if (typeof dialog.close === "function") {
      dialog.close();
    } else {
      dialog.removeAttribute("open");
      setDraft(initial);
    }
  }

  function handleDialogClose() {
    setOpen(false);

    if (committed.current) {
      committed.current = false;
      return;
    }

    setDraft(initial);
  }

  function navigate(filters: LibraryFilters) {
    const params = filtersToParams(filters);
    const query = params.toString();

    router.push(query ? `${pathname}?${query}` : pathname);
  }

  function apply() {
    committed.current = true;
    navigate(draft);
    closeDialog();
  }

  function clear() {
    committed.current = true;
    setDraft(EMPTY_FILTERS);
    router.push(pathname);
    closeDialog();
  }

  function remove(key: keyof LibraryFilters) {
    setDraft((current) => ({
      ...current,
      [key]: key === "search" ? "" : null,
    }));
  }

  const chips: Array<{
    key: keyof LibraryFilters;
    label: string;
  }> = [];

  if (draft.search) {
    chips.push({ key: "search", label: draft.search });
  }
  if (draft.mealType) {
    chips.push({ key: "mealType", label: t(`meal.${draft.mealType}`) });
  }
  if (draft.dishType) {
    chips.push({ key: "dishType", label: t(`dish.${draft.dishType}`) });
  }
  if (draft.category) {
    chips.push({ key: "category", label: t(`category.${draft.category}`) });
  }
  if (draft.maxMinutes) {
    chips.push({
      key: "maxMinutes",
      label: t("timeOption", { count: draft.maxMinutes }),
    });
  }

  const activeCount = countActive(initial);

  return (
    <>
      <Button
        aria-haspopup="dialog"
        aria-expanded={open}
        className="gap-2"
        onClick={openDialog}
        size="md"
        type="button"
        variant="secondary"
      >
        <FunnelSimple aria-hidden="true" size={16} />
        {t("filtersAction")}
        {activeCount > 0 ? (
          <span className="grid size-5 place-items-center rounded-full bg-ink font-mono text-[10px] text-canvas">
            {activeCount}
          </span>
        ) : null}
      </Button>

      <dialog
        aria-labelledby="library-filters-title"
        className="m-auto max-h-[90dvh] w-[calc(100%-2rem)] max-w-3xl overflow-y-auto rounded-card border border-line bg-surface p-0 text-ink backdrop:bg-canvas/80 backdrop:backdrop-blur-sm"
        onClose={handleDialogClose}
        onClick={(event) => {
          if (event.target === event.currentTarget) {
            closeDialog();
          }
        }}
        ref={dialogRef}
      >
        <div className="sticky top-0 z-10 flex items-start justify-between gap-4 border-b border-line bg-surface px-5 py-4">
          <div className="min-w-0">
            <h2
              className="font-display text-2xl leading-tight tracking-[-0.02em] text-ink"
              id="library-filters-title"
            >
              {t("filtersLabel")}
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-ink-muted">
              {t("filtersHint")}
            </p>
          </div>

          <button
            aria-label={t("closeFilters")}
            className="grid size-11 shrink-0 place-items-center rounded-control text-ink-muted transition-colors hover:bg-raised hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-surface"
            onClick={closeDialog}
            type="button"
          >
            <X aria-hidden="true" size={18} />
          </button>
        </div>

        <div className="space-y-6 px-5 py-5">
          <div className="space-y-1.5">
            <label
              className="block font-mono text-[11px] uppercase tracking-[0.14em] text-ink-muted"
              htmlFor="library-search"
            >
              {t("searchLabel")}
            </label>
            <input
              autoComplete="off"
              className="h-11 w-full rounded-control border border-line bg-canvas px-3 text-sm text-ink placeholder:text-ink-muted/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-surface"
              id="library-search"
              onChange={(event) =>
                setDraft((current) => ({
                  ...current,
                  search: event.target.value,
                }))
              }
              placeholder={t("searchPlaceholder")}
              type="search"
              value={draft.search}
            />
          </div>

          <fieldset>
            <legend className="font-mono text-[11px] uppercase tracking-[0.14em] text-ink-muted">
              {t("categoryLabel")}
            </legend>

            <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
              <button
                aria-pressed={draft.category === null}
                className={cn(
                  "flex min-h-24 min-w-0 flex-col items-center justify-center gap-2 rounded-control border px-3 py-4 text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-surface",
                  draft.category === null
                    ? "border-ink bg-raised text-ink"
                    : "border-line text-ink-muted hover:bg-raised hover:text-ink",
                )}
                onClick={() => setDraft((current) => ({ ...current, category: null }))}
                type="button"
              >
                <FunnelSimple aria-hidden="true" size={22} />
                <span className="break-words text-center">
                  {t("categoryAny")}
                </span>
              </button>

              {DISH_CATEGORIES.map((category) => {
                const label = t(`category.${category}`);
                const selected = draft.category === category;

                return (
                  <button
                    aria-pressed={selected}
                    className={cn(
                      "group relative min-w-0 overflow-hidden rounded-control border text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-surface",
                      selected
                        ? "border-accent-ink ring-1 ring-accent-ink"
                        : "border-line hover:border-ink-muted",
                    )}
                    key={category}
                    onClick={() =>
                      setDraft((current) => ({ ...current, category }))
                    }
                    type="button"
                  >
                    <span className="relative block aspect-[4/3] w-full bg-raised">
                      {failedCovers.has(category) ? (
                        <span className="grid h-full w-full place-items-center px-2 text-center font-mono text-[10px] uppercase tracking-[0.12em] text-ink-muted">
                          {label}
                        </span>
                      ) : (
                        <Image
                          alt={t("categoryCoverAlt", { category: label })}
                          className="object-cover"
                          fill
                          onError={() =>
                            setFailedCovers((current) => {
                              const next = new Set(current);
                              next.add(category);
                              return next;
                            })
                          }
                          sizes="(max-width: 640px) 50vw, (max-width: 768px) 33vw, 25vw"
                          src={categoryCover(category)}
                        />
                      )}
                    </span>
                    <span
                      className={cn(
                        "block break-words px-2.5 py-2 text-sm",
                        selected ? "text-ink" : "text-ink-muted",
                      )}
                    >
                      {label}
                    </span>
                  </button>
                );
              })}
            </div>
          </fieldset>

          <div className="grid gap-3 sm:grid-cols-3">
            <div className="space-y-1.5">
              <label
                className="block font-mono text-[11px] uppercase tracking-[0.14em] text-ink-muted"
                htmlFor="library-meal"
              >
                {t("mealLabel")}
              </label>
              <Select
                className="h-11"
                id="library-meal"
                onChange={(event) =>
                  setDraft((current) => ({
                    ...current,
                    mealType: (event.target.value || null) as MealType | null,
                  }))
                }
                value={draft.mealType ?? ""}
              >
                <option value="">{t("mealAny")}</option>
                {MEAL_TYPES.map((meal) => (
                  <option key={meal} value={meal}>
                    {t(`meal.${meal}`)}
                  </option>
                ))}
              </Select>
            </div>

            <div className="space-y-1.5">
              <label
                className="block font-mono text-[11px] uppercase tracking-[0.14em] text-ink-muted"
                htmlFor="library-dish"
              >
                {t("dishLabel")}
              </label>
              <Select
                className="h-11"
                id="library-dish"
                onChange={(event) =>
                  setDraft((current) => ({
                    ...current,
                    dishType: (event.target.value || null) as DishType | null,
                  }))
                }
                value={draft.dishType ?? ""}
              >
                <option value="">{t("dishAny")}</option>
                {DISH_TYPES.map((dish) => (
                  <option key={dish} value={dish}>
                    {t(`dish.${dish}`)}
                  </option>
                ))}
              </Select>
            </div>

            <div className="space-y-1.5">
              <label
                className="block font-mono text-[11px] uppercase tracking-[0.14em] text-ink-muted"
                htmlFor="library-max"
              >
                {t("timeLabel")}
              </label>
              <Select
                className="h-11"
                id="library-max"
                onChange={(event) =>
                  setDraft((current) => ({
                    ...current,
                    maxMinutes: (event.target.value
                      ? Number(event.target.value)
                      : null) as MaxMinutes | null,
                  }))
                }
                value={draft.maxMinutes ?? ""}
              >
                <option value="">{t("timeAny")}</option>
                {MAX_MINUTES_OPTIONS.map((minutes) => (
                  <option key={minutes} value={minutes}>
                    {t("timeOption", { count: minutes })}
                  </option>
                ))}
              </Select>
            </div>
          </div>

          {chips.length > 0 ? (
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-ink-muted">
                {t("activeFilters")}
              </span>
              {chips.map((chip) => (
                <button
                  aria-label={t("removeFilter", { label: chip.label })}
                  className="rounded-full border border-line bg-raised px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.08em] text-ink-muted hover:text-ink"
                  key={chip.key}
                  onClick={() => remove(chip.key)}
                  type="button"
                >
                  {chip.label} ×
                </button>
              ))}
              <button
                className="font-mono text-[10px] uppercase tracking-[0.08em] text-ink-muted underline underline-offset-4 hover:text-ink"
                onClick={clear}
                type="button"
              >
                {t("clearFilters")}
              </button>
            </div>
          ) : null}
        </div>

        <div className="sticky bottom-0 flex flex-wrap items-center justify-end gap-2 border-t border-line bg-surface px-5 py-4">
          <Button onClick={closeDialog} type="button" variant="ghost">
            {t("closeFilters")}
          </Button>
          <Button onClick={apply} type="button">
            {t("applyFilters")}
          </Button>
        </div>
      </dialog>
    </>
  );
}

