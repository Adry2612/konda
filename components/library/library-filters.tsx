"use client";

import { useTranslations } from "next-intl";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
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

export function LibraryFiltersForm({
  initial,
}: {
  initial: LibraryFilters;
}) {
  const t = useTranslations("library");
  const router = useRouter();
  const pathname = usePathname();
  const [search, setSearch] = useState(initial.search);

  function apply(next: Partial<LibraryFilters>) {
    const params = filtersToParams({ ...initial, ...next });
    const query = params.toString();

    router.push(query ? `${pathname}?${query}` : pathname);
  }

  const active: Array<{ key: string; label: string; clear: Partial<LibraryFilters> }> = [];

  if (initial.search) {
    active.push({
      key: "q",
      label: initial.search,
      clear: { search: "" },
    });
  }

  if (initial.mealType) {
    active.push({
      key: "meal",
      label: t(`meal.${initial.mealType}`),
      clear: { mealType: null },
    });
  }

  if (initial.dishType) {
    active.push({
      key: "dish",
      label: t(`dish.${initial.dishType}`),
      clear: { dishType: null },
    });
  }

  if (initial.category) {
    active.push({
      key: "category",
      label: t(`category.${initial.category}`),
      clear: { category: null },
    });
  }

  if (initial.maxMinutes) {
    active.push({
      key: "max",
      label: t("timeOption", { count: initial.maxMinutes }),
      clear: { maxMinutes: null },
    });
  }

  return (
    <section aria-label={t("filtersLabel")} className="mt-8">
      <form
        className="flex flex-wrap items-end gap-3"
        onSubmit={(event) => {
          event.preventDefault();
          apply({ search });
        }}
      >
        <div className="min-w-56 flex-1 space-y-1.5">
          <label
            className="block font-mono text-[11px] uppercase tracking-[0.14em] text-ink-muted"
            htmlFor="library-search"
          >
            {t("searchLabel")}
          </label>
          <input
            key={initial.search}
            autoComplete="off"
            className="h-10 w-full rounded-control border border-line bg-canvas px-3 text-sm text-ink placeholder:text-ink-muted/60"
            defaultValue={initial.search}
            id="library-search"
            onChange={(event) => setSearch(event.target.value)}
            placeholder={t("searchPlaceholder")}
            type="search"
          />
        </div>

        <div className="space-y-1.5">
          <label
            className="block font-mono text-[11px] uppercase tracking-[0.14em] text-ink-muted"
            htmlFor="library-meal"
          >
            {t("mealLabel")}
          </label>
          <Select
            className="h-10"
            id="library-meal"
            onChange={(event) =>
              apply({
                mealType: (event.target.value || null) as MealType | null,
              })
            }
            value={initial.mealType ?? ""}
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
            htmlFor="library-category"
          >
            {t("categoryLabel")}
          </label>
          <Select
            className="h-10"
            id="library-category"
            onChange={(event) =>
              apply({
                category: (event.target.value || null) as DishCategory | null,
              })
            }
            value={initial.category ?? ""}
          >
            <option value="">{t("categoryAny")}</option>
            {DISH_CATEGORIES.map((category) => (
              <option key={category} value={category}>
                {t(`category.${category}`)}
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
            className="h-10"
            id="library-dish"
            onChange={(event) =>
              apply({
                dishType: (event.target.value || null) as DishType | null,
              })
            }
            value={initial.dishType ?? ""}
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
            className="h-10"
            id="library-max"
            onChange={(event) =>
              apply({
                maxMinutes: (event.target.value
                  ? Number(event.target.value)
                  : null) as MaxMinutes | null,
              })
            }
            value={initial.maxMinutes ?? ""}
          >
            <option value="">{t("timeAny")}</option>
            {MAX_MINUTES_OPTIONS.map((minutes) => (
              <option key={minutes} value={minutes}>
                {t("timeOption", { count: minutes })}
              </option>
            ))}
          </Select>
        </div>

        <Button size="sm" type="submit" variant="secondary">
          {t("searchLabel")}
        </Button>
      </form>

      {active.length > 0 ? (
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-ink-muted">
            {t("activeFilters")}
          </span>
          {active.map((item) => (
            <button
              key={item.key}
              className="rounded-full border border-line bg-raised px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.08em] text-ink-muted hover:text-ink"
              onClick={() => apply(item.clear)}
              type="button"
            >
              {item.label} ×
            </button>
          ))}
          <button
            className="font-mono text-[10px] uppercase tracking-[0.08em] text-ink-muted underline underline-offset-4 hover:text-ink"
            onClick={() => router.push(pathname)}
            type="button"
          >
            {t("clearFilters")}
          </button>
        </div>
      ) : null}
    </section>
  );
}
