"use client";

import Image from "next/image";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { useTranslations } from "next-intl";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { cn } from "@/lib/cn";
import {
  DISH_CATEGORIES,
  FOOD_TYPES,
  MEAL_TYPES,
  filtersToParams,
  type DishCategory,
  type FoodType,
  type LibraryFilters,
  type MealType,
} from "@/lib/recipes/filters";

const EASE = [0.16, 1, 0.3, 1] as const;

type FilterOption<V extends string> = {
  value: V;
  label: string;
  active: boolean;
};

function categoryCover(category: DishCategory): string {
  return `/filter-covers/${category}.webp`;
}

/**
 * Opciones de un grupo desplegable: se anima la altura y la opacidad al
 * abrir/cerrar, y cada opción entra con un pequeño retardo escalonado.
 */
function FilterOptions<V extends string>({
  open,
  options,
  onSelect,
}: {
  open: boolean;
  options: Array<FilterOption<V>>;
  onSelect: (value: V) => void;
}) {
  const reduceMotion = useReducedMotion();

  return (
    <AnimatePresence initial={false}>
      {open ? (
        <motion.div
          className="overflow-hidden"
          exit={reduceMotion ? { opacity: 0 } : { height: 0, opacity: 0 }}
          initial={reduceMotion ? { opacity: 0 } : { height: 0, opacity: 0 }}
          animate={
            reduceMotion ? { opacity: 1 } : { height: "auto", opacity: 1 }
          }
          transition={{ duration: 0.32, ease: EASE }}
        >
          <div className="pt-2">
            <div className="flex flex-wrap gap-2 rounded-card border border-line bg-surface p-3">
              {options.map((option, index) => (
                <motion.button
                  aria-pressed={option.active}
                  className={cn(
                    "inline-flex min-h-11 items-center rounded-full border px-4 text-sm transition-colors active:scale-[0.98]",
                    option.active
                      ? "border-ink bg-ink text-canvas"
                      : "border-line text-ink hover:border-ink-muted/60 hover:bg-raised",
                  )}
                  initial={reduceMotion ? false : { opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{
                    duration: 0.28,
                    ease: EASE,
                    delay: index * 0.03,
                  }}
                  key={option.value}
                  onClick={() => onSelect(option.value)}
                  type="button"
                >
                  {option.label}
                </motion.button>
              ))}
            </div>
          </div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}

/**
 * Panel de selección del recetario: buscador, botones desplegables de momento
 * del día y tipo de comida, toggle de recetas fit y portadas por categoría.
 * La categoría abre su propia ruta (`/recetario/<categoria>`); el buscador y
 * los botones filtran en la URL.
 */
export function RecipeBookFilters({ initial }: { initial: LibraryFilters }) {
  const t = useTranslations("filters");
  const tLabels = useTranslations("library");
  const router = useRouter();
  const pathname = usePathname();
  const [search, setSearch] = useState(initial.search);
  const [openGroup, setOpenGroup] = useState<"meal" | "food" | null>(null);
  const [failedCovers, setFailedCovers] = useState<Set<DishCategory>>(
    () => new Set(),
  );

  const mealOptions: Array<FilterOption<MealType>> = MEAL_TYPES.map((meal) => ({
    value: meal,
    label: tLabels(`meal.${meal}`),
    active: initial.mealType === meal,
  }));

  const foodOptions: Array<FilterOption<FoodType>> = FOOD_TYPES.map((food) => ({
    value: food,
    label: tLabels(`food.${food}`),
    active: initial.foodType === food,
  }));

  function patch(patch: Partial<LibraryFilters>) {
    const query = filtersToParams({ ...initial, ...patch }).toString();

    router.push(query ? `${pathname}?${query}` : pathname);
  }

  function submitSearch(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    patch({ search });
  }

  const triggerClass = (open: boolean) =>
    cn(
      "inline-flex min-h-11 items-center gap-1.5 rounded-full border px-4 text-sm transition-colors active:scale-[0.98]",
      open
        ? "border-ink text-ink"
        : "border-line text-ink hover:border-ink-muted/60 hover:bg-raised",
    );

  return (
    <section aria-label={t("filtersLabel")} className="mt-10 space-y-6">
      <form onSubmit={submitSearch} role="search">
        <label
          className="block font-mono text-[11px] uppercase tracking-[0.14em] text-ink-muted"
          htmlFor="filters-search"
        >
          {t("searchLabel")}
        </label>
        <input
          autoComplete="off"
          className="mt-1.5 h-11 w-full rounded-control border border-line bg-canvas px-3 text-sm text-ink placeholder:text-ink-muted/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-canvas"
          id="filters-search"
          onChange={(event) => setSearch(event.target.value)}
          placeholder={t("searchPlaceholder")}
          type="search"
          value={search}
        />
      </form>

      <div>
        <div className="flex flex-wrap gap-2">
          <button
            aria-expanded={openGroup === "meal"}
            className={triggerClass(openGroup === "meal")}
            onClick={() =>
              setOpenGroup(openGroup === "meal" ? null : "meal")
            }
            type="button"
          >
            {t("mealLabel")}
            <span
              aria-hidden="true"
              className={cn(
                "text-ink-muted transition-transform duration-300 ease-editorial",
                openGroup === "meal" && "rotate-180",
              )}
            >
              ⌄
            </span>
          </button>

          <button
            aria-expanded={openGroup === "food"}
            className={triggerClass(openGroup === "food")}
            onClick={() =>
              setOpenGroup(openGroup === "food" ? null : "food")
            }
            type="button"
          >
            {t("foodLabel")}
            <span
              aria-hidden="true"
              className={cn(
                "text-ink-muted transition-transform duration-300 ease-editorial",
                openGroup === "food" && "rotate-180",
              )}
            >
              ⌄
            </span>
          </button>

          <button
            aria-pressed={initial.isFit}
            className={cn(
              "inline-flex min-h-11 items-center rounded-full border px-4 text-sm transition-colors active:scale-[0.98]",
              initial.isFit
                ? "border-ink bg-ink text-canvas"
                : "border-line text-ink hover:border-ink-muted/60 hover:bg-raised",
            )}
            onClick={() => patch({ isFit: !initial.isFit })}
            type="button"
          >
            {t("fitLabel")}
          </button>
        </div>

        <FilterOptions
          open={openGroup === "meal"}
          options={mealOptions}
          onSelect={(value) =>
            patch({ mealType: initial.mealType === value ? null : value })
          }
        />
        <FilterOptions
          open={openGroup === "food"}
          options={foodOptions}
          onSelect={(value) =>
            patch({ foodType: initial.foodType === value ? null : value })
          }
        />
      </div>

      <fieldset>
        <legend className="font-mono text-[11px] uppercase tracking-[0.14em] text-ink-muted">
          {t("categoryLabel")}
        </legend>

        <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
          {DISH_CATEGORIES.map((category) => {
            const label = tLabels(`category.${category}`);

            return (
              <button
                className="group relative min-w-0 overflow-hidden rounded-control border border-line text-left transition-colors hover:border-ink-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-canvas"
                key={category}
                onClick={() => router.push(`/recetario/${category}`)}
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
                      className="object-cover transition-transform duration-500 ease-editorial group-hover:scale-[1.03]"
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
                <span className="block break-words px-2.5 py-2 text-sm text-ink-muted">
                  {label}
                </span>
              </button>
            );
          })}
        </div>
      </fieldset>
    </section>
  );
}
