"use client";

import { useTranslations } from "next-intl";
import { AnnotatedText } from "@/components/glossary/annotated-text";
import { useServings } from "@/components/recipe/servings-provider";
import {
  formatQuantity,
  scaleIngredient,
  servingsFactor,
} from "@/lib/recipes/scale";

type Ingredient = {
  id: string;
  name: string;
  quantity: number | null;
  unit: string | null;
  note: string | null;
  firstStep: number | null;
};

export function ScaledIngredients({
  ingredients,
}: {
  ingredients: Ingredient[];
}) {
  const t = useTranslations("recipe");
  const { base, servings, reset } = useServings();
  const factor = servingsFactor(servings, base);
  const adjusted = servings !== null && base !== null && servings !== base;

  return (
    <div>
      {adjusted ? (
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-control border border-line bg-surface px-3 py-2 text-xs text-ink-muted">
          <span>{t("adjustedServings", { count: servings })}</span>
          <button
            className="underline underline-offset-4 hover:text-ink"
            onClick={reset}
            type="button"
          >
            {t("resetServings")}
          </button>
        </div>
      ) : null}

      <ul>
        {ingredients.map((ingredient) => {
          const scaled = scaleIngredient(ingredient, factor);

          return (
            <li
              key={ingredient.id}
              className="flex items-baseline justify-between gap-4 border-b border-line py-2.5 last:border-0"
            >
              <span className="text-sm text-ink">
                <AnnotatedText text={ingredient.name} />
                {ingredient.firstStep !== null ? (
                  <span className="ml-2 font-mono text-[10px] uppercase tracking-[0.08em] text-ink-muted">
                    {t("ingredientStep", { step: ingredient.firstStep })}
                  </span>
                ) : null}
              </span>
              <span className="shrink-0 font-mono text-xs text-ink-muted">
                {scaled.quantity !== null ? (
                  formatQuantity(scaled.quantity, scaled.unit)
                ) : (
                  <AnnotatedText text={ingredient.note ?? t("noQuantity")} />
                )}
              </span>
            </li>
          );
        })}
      </ul>

      {factor >= 2 ? (
        <p className="mt-3 text-xs text-ink-muted">{t("spiceNote")}</p>
      ) : null}
    </div>
  );
}
