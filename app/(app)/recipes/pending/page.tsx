import { getLocale, getTranslations } from "next-intl/server";
import Link from "next/link";
import { CoverImage } from "@/components/library/cover-image";
import { DiscardPendingButton } from "@/components/pending/discard-pending-button";
import { listPendingRecipes } from "@/lib/pending/queries";

export default async function PendingRecipesPage() {
  const [recipes, t, locale] = await Promise.all([
    listPendingRecipes(),
    getTranslations("pending"),
    getLocale(),
  ]);
  const dateFormat = new Intl.DateTimeFormat(locale === "en" ? "en" : "es", {
    dateStyle: "medium",
  });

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

      {recipes.length === 0 ? (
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
          <p className="mt-6 font-mono text-xs text-ink-muted">
            {t("count", { count: recipes.length })}
          </p>

          <ul className="mt-4 border-t border-line">
            {recipes.map((recipe) => (
              <li
                className="flex flex-wrap items-start gap-4 border-b border-line py-5"
                key={recipe.id}
              >
                {recipe.coverUrl ? (
                  <div className="w-28 shrink-0 overflow-hidden rounded-control border border-line">
                    <CoverImage
                      alt={t("imageAlt", { title: recipe.title })}
                      sizes="112px"
                      sources={[recipe.coverUrl]}
                    />
                  </div>
                ) : null}

                <div className="min-w-0 flex-1">
                  <Link
                    className="font-display text-2xl leading-tight tracking-[-0.02em] text-ink underline-offset-4 hover:underline"
                    href={`/recipes/pending/${recipe.id}`}
                  >
                    {recipe.title}
                  </Link>
                  <p className="mt-1 break-words font-mono text-[10px] uppercase tracking-[0.08em] text-ink-muted">
                    {t("source", { name: recipe.sourceName })}
                  </p>
                  <p className="mt-1 text-xs text-ink-muted">
                    {t("importedAt", {
                      date: dateFormat.format(new Date(recipe.createdAt)),
                    })}
                  </p>
                </div>

                <div className="flex shrink-0 flex-wrap items-center gap-2">
                  <Link
                    className="inline-flex h-9 items-center rounded-control border border-line px-3 text-sm text-ink transition-colors hover:bg-raised"
                    href={`/recipes/pending/${recipe.id}`}
                  >
                    {t("review")}
                  </Link>
                  <DiscardPendingButton id={recipe.id} />
                </div>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
