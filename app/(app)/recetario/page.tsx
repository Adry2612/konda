import { getTranslations } from "next-intl/server";
import Link from "next/link";
import { CategoryIndex } from "@/components/recipe-book/category-index";
import { RecipeCard } from "@/components/library/recipe-card";
import { parseLibraryFilters } from "@/lib/recipes/filters";
import { groupRecipesByCategory } from "@/lib/recipes/group";
import { listRecipes } from "@/lib/recipes/queries";

export default async function RecipeBookPage() {
  const [recipes, t, tLibrary] = await Promise.all([
    listRecipes(parseLibraryFilters({})),
    getTranslations("recipeBook"),
    getTranslations("library"),
  ]);
  const groups = groupRecipesByCategory(recipes);

  return (
    <div className="mx-auto w-full max-w-5xl px-6 py-12">
      <header>
        <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-ink-muted">
          {t("eyebrow")}
        </p>
        <h1 className="mt-3 font-display text-5xl leading-[1.05] tracking-[-0.03em] text-ink">
          {t("title")}
        </h1>
        <p className="mt-4 max-w-xl text-sm leading-relaxed text-ink-muted">
          {t("subtitle")}
        </p>
      </header>

      {groups.length === 0 ? (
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
      ) : (
        <>
          <CategoryIndex groups={groups} />

          <div className="mt-10 space-y-12">
            {groups.map((group) => (
              <section
                aria-labelledby={`category-${group.category}-title`}
                className="scroll-mt-24"
                id={`category-${group.category}`}
                key={group.category}
              >
                <div className="flex items-baseline justify-between gap-4 border-b border-line pb-3">
                  <h2
                    className="font-display text-3xl tracking-[-0.02em] text-ink"
                    id={`category-${group.category}-title`}
                  >
                    {tLibrary(`category.${group.category}`)}
                  </h2>
                  <span className="font-mono text-xs text-ink-muted">
                    {t("count", { count: group.recipes.length })}
                  </span>
                </div>
                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  {group.recipes.map((recipe) => (
                    <RecipeCard key={recipe.id} recipe={recipe} />
                  ))}
                </div>
              </section>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
