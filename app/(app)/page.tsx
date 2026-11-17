import { getTranslations } from "next-intl/server";
import Link from "next/link";
import { LibraryFiltersForm } from "@/components/library/library-filters";
import { RecipeCard } from "@/components/library/recipe-card";
import { countPendingRecipes } from "@/lib/pending/queries";
import {
  filtersToParams,
  hasActiveFilters,
  parseLibraryFilters,
} from "@/lib/recipes/filters";
import { listRecipes } from "@/lib/recipes/queries";

type LibrarySearchParams = Promise<
  Record<string, string | string[] | undefined>
>;

export default async function LibraryPage({
  searchParams,
}: {
  searchParams: LibrarySearchParams;
}) {
  const params = await searchParams;
  const filters = parseLibraryFilters(params);
  const [recipes, pendingCount, t] = await Promise.all([
    listRecipes(filters),
    countPendingRecipes(),
    getTranslations("library"),
  ]);
  const active = hasActiveFilters(filters);

  return (
    <div className="mx-auto w-full max-w-5xl px-6 py-12">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-ink-muted">
            {t("eyebrow")}
          </p>
          <h1 className="mt-3 font-display text-5xl leading-[1.05] tracking-[-0.03em] text-ink">
            {t("title")}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <LibraryFiltersForm
            initial={filters}
            key={filtersToParams(filters).toString()}
          />

          <Link
            className="inline-flex h-11 items-center rounded-control border border-line px-5 text-sm font-medium text-ink transition-colors hover:bg-raised"
            href="/recipes/pending"
          >
            {t("pendingLink", { count: pendingCount })}
          </Link>

          <Link
            className="inline-flex h-11 items-center rounded-control bg-ink px-5 text-sm font-medium text-canvas"
            href="/recipes/new"
          >
            {t("newRecipe")}
          </Link>
        </div>
      </header>

      {recipes.length === 0 ? (
        <section className="mt-10 rounded-card border border-line bg-surface p-8">
          <h2 className="font-display text-2xl tracking-[-0.02em] text-ink">
            {active ? t("noResultsTitle") : t("emptyTitle")}
          </h2>
          <p className="mt-3 max-w-md text-sm leading-relaxed text-ink-muted">
            {active ? t("noResultsBody") : t("emptyBody")}
          </p>
          <div className="mt-5">
            {active ? (
              <Link
                className="inline-flex h-10 items-center rounded-control border border-line px-4 text-sm text-ink hover:bg-raised"
                href="/"
              >
                {t("clearFilters")}
              </Link>
            ) : (
              <Link
                className="inline-flex h-10 items-center rounded-control bg-ink px-4 text-sm font-medium text-canvas"
                href="/recipes/new"
              >
                {t("emptyAction")}
              </Link>
            )}
          </div>
        </section>
      ) : (
        <>
          <p className="mt-6 font-mono text-xs text-ink-muted">
            {t("recipeCount", { count: recipes.length })}
          </p>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            {recipes.map((recipe) => (
              <RecipeCard key={recipe.id} recipe={recipe} />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
