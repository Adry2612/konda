import { getTranslations } from "next-intl/server";
import Link from "next/link";
import { notFound } from "next/navigation";
import { RecipeCard } from "@/components/library/recipe-card";
import { DISH_CATEGORIES, type DishCategory } from "@/lib/recipes/categories";
import { listRecipes } from "@/lib/recipes/queries";

export default async function CategoryPage({
  params,
}: {
  params: Promise<{ category: string }>;
}) {
  const { category } = await params;

  if (!(DISH_CATEGORIES as readonly string[]).includes(category)) {
    notFound();
  }

  const [recipes, t, tLibrary] = await Promise.all([
    listRecipes({
      search: "",
      mealType: null,
      dishType: null,
      foodType: null,
      isFit: false,
      category: category as DishCategory,
      maxMinutes: null,
    }),
    getTranslations("recipeBook"),
    getTranslations("library"),
  ]);

  return (
    <div className="mx-auto w-full max-w-5xl px-6 py-12">
      <Link
        className="inline-flex items-center gap-1 text-sm text-ink-muted underline-offset-4 hover:text-ink hover:underline"
        href="/recetario"
      >
        {t("backToBook")}
      </Link>

      <header className="mt-6">
        <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-ink-muted">
          {t("eyebrow")}
        </p>
        <h1 className="mt-3 font-display text-5xl leading-[1.05] tracking-[-0.03em] text-ink">
          {tLibrary(`category.${category}`)}
        </h1>
        <p className="mt-4 text-sm leading-relaxed text-ink-muted">
          {t("count", { count: recipes.length })}
        </p>
      </header>

      {recipes.length > 0 ? (
        <div className="mt-8 grid gap-4 sm:grid-cols-2">
          {recipes.map((recipe) => (
            <RecipeCard key={recipe.id} recipe={recipe} />
          ))}
        </div>
      ) : (
        <section className="mt-8 rounded-card border border-line bg-surface p-8">
          <h2 className="font-display text-2xl tracking-[-0.02em] text-ink">
            {t("noResultsTitle")}
          </h2>
        </section>
      )}
    </div>
  );
}
