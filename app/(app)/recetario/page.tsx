import { getTranslations } from "next-intl/server";
import Link from "next/link";
import { RecipeCard } from "@/components/library/recipe-card";
import { RecipeBookFilters } from "@/components/recipe-book/filters";
import { countPendingRecipes } from "@/lib/pending/queries";
import {
  filtersToParams,
  hasActiveFilters,
  parseLibraryFilters,
} from "@/lib/recipes/filters";
import { listRecipes } from "@/lib/recipes/queries";

type RecipeBookSearchParams = Promise<
  Record<string, string | string[] | undefined>
>;

export default async function RecipeBookPage({
  searchParams,
}: {
  searchParams: RecipeBookSearchParams;
}) {
  const params = await searchParams;
  const filters = parseLibraryFilters(params);
  const active = hasActiveFilters(filters);
  const [recipes, pendingCount, t] = await Promise.all([
    listRecipes(filters),
    countPendingRecipes(),
    getTranslations("recipeBook"),
  ]);

  return (
    <div className="mx-auto w-full max-w-5xl px-6 py-12">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-ink-muted">
            {t("eyebrow")}
          </p>
          <h1 className="mt-3 font-display text-5xl leading-[1.05] tracking-[-0.03em] text-ink">
            {t("title")}
          </h1>
          <p className="mt-4 max-w-xl text-sm leading-relaxed text-ink-muted">
            {active ? t("subtitleFilters") : t("subtitle")}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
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

      {active ? (
        <>
          <Link
            className="mt-8 inline-flex items-center gap-1 text-sm text-ink-muted underline-offset-4 hover:text-ink hover:underline"
            href="/recetario"
          >
            {t("backToBook")}
          </Link>

          {recipes.length > 0 ? (
            <div className="mt-6 grid gap-4 sm:grid-cols-2">
              {recipes.map((recipe) => (
                <RecipeCard key={recipe.id} recipe={recipe} />
              ))}
            </div>
          ) : (
            <section className="mt-6 rounded-card border border-line bg-surface p-8">
              <h2 className="font-display text-2xl tracking-[-0.02em] text-ink">
                {t("noResultsTitle")}
              </h2>
              <p className="mt-3 max-w-md text-sm leading-relaxed text-ink-muted">
                {t("noResultsBody")}
              </p>
            </section>
          )}
        </>
      ) : (
        <>
          <RecipeBookFilters
            initial={filters}
            key={filtersToParams(filters).toString()}
          />

          {recipes.length > 0 ? (
            <section className="mt-10 rounded-card border border-line bg-surface p-8">
              <h2 className="font-display text-2xl tracking-[-0.02em] text-ink">
                {t("promptTitle")}
              </h2>
              <p className="mt-3 max-w-md text-sm leading-relaxed text-ink-muted">
                {t("promptBody")}
              </p>
            </section>
          ) : (
            <section className="mt-10 rounded-card border border-line bg-surface p-8">
              <h2 className="font-display text-2xl tracking-[-0.02em] text-ink">
                {t("emptyTitle")}
              </h2>
              <p className="mt-3 max-w-md text-sm leading-relaxed text-ink-muted">
                {t("emptyBody")}
              </p>
              <Link
                className="mt-5 inline-flex h-10 items-center rounded-control bg-ink px-4 text-sm font-medium text-canvas"
                href="/recipes/new"
              >
                {t("emptyAction")}
              </Link>
            </section>
          )}
        </>
      )}
    </div>
  );
}
