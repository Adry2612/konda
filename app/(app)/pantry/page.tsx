import { getTranslations } from "next-intl/server";
import Link from "next/link";
import { listIngredientHistory } from "@/lib/ingredients/queries";
import {
  hasAnyRecipe,
  listPantryItems,
  listPantryMatches,
} from "@/lib/pantry/queries";
import { PantryManager } from "./pantry-manager";
import { PantryMatches } from "./pantry-matches";

export default async function PantryPage() {
  const [items, matches, anyRecipe, history, t] = await Promise.all([
    listPantryItems(),
    listPantryMatches(),
    hasAnyRecipe(),
    listIngredientHistory(),
    getTranslations("pantry"),
  ]);

  const available = items.map((item) => item.name);
  const hasItems = items.length > 0;

  return (
    <div className="mx-auto w-full max-w-5xl px-6 py-12">
      <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-ink-muted">
        {t("eyebrow")}
      </p>
      <h1 className="mt-3 font-display text-5xl leading-[1.05] tracking-[-0.03em] text-ink">
        {t("title")}
      </h1>

      <div className="mt-10 grid gap-10 lg:grid-cols-2">
        <section>
          <PantryManager history={history} items={items} />
        </section>

        <section>
          {!hasItems ? (
            <div className="rounded-card border border-line bg-surface p-6">
              <h2 className="font-display text-2xl tracking-[-0.02em] text-ink">
                {t("emptyTitle")}
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-ink-muted">
                {t("emptyBody")}
              </p>
            </div>
          ) : !anyRecipe ? (
            <div className="rounded-card border border-line bg-surface p-6">
              <h2 className="font-display text-2xl tracking-[-0.02em] text-ink">
                {t("noRecipesTitle")}
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-ink-muted">
                {t("noRecipesBody")}
              </p>
              <Link
                className="mt-5 inline-flex h-10 items-center rounded-control bg-ink px-4 text-sm font-medium text-canvas"
                href="/recipes/new"
              >
                {t("noRecipesAction")}
              </Link>
            </div>
          ) : matches.length === 0 ? (
            <div className="rounded-card border border-line bg-surface p-6">
              <h2 className="font-display text-2xl tracking-[-0.02em] text-ink">
                {t("noMatchesTitle")}
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-ink-muted">
                {t("noMatchesBody")}
              </p>
            </div>
          ) : (
            <PantryMatches available={available} matches={matches} />
          )}
        </section>
      </div>
    </div>
  );
}
