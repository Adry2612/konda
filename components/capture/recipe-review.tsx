"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { useState, type ReactNode } from "react";
import { RecipeSteps } from "@/components/chef-modes/recipe-steps";
import { AnnotatedText } from "@/components/glossary/annotated-text";
import { MacroSelector } from "@/components/recipe/macro-selector";
import { MiseEnPlace } from "@/components/recipe/mise-en-place";
import { RecipeScreen } from "@/components/recipe/recipe-screen";
import { RecipeStatBar } from "@/components/recipe/recipe-stat-bar";
import { RecipeTips } from "@/components/recipe/recipe-tips";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { ExtractionWarning } from "@/lib/ai/handler";
import { cn } from "@/lib/cn";
import { capitalizeIngredientName } from "@/lib/recipes/format";
import { formatQuantity } from "@/lib/recipes/scale";
import { isRecipeTag } from "@/lib/recipes/tags";
import { activeMinutes } from "@/lib/recipes/time";
import type { RecipeDraftWithStyled } from "@/lib/schemas/recipe";

export type RecipeReviewProps = {
  draft: RecipeDraftWithStyled;
  media: ReactNode | null;
  position?: { current: number; total: number } | null;
  busy?: boolean;
  disabled?: boolean;
  savedId?: string | null;
  coverWarning?: boolean;
  coverSkipped?: number;
  warnings?: ExtractionWarning[];
  error?: { message: string } | null;
  eyebrow?: string;
  subtitle?: string;
  saveLabel?: string;
  savingLabel?: string;
  discardLabel?: string;
  onSave: () => void;
  onDiscard: () => void;
  onUpdate: (patch: Partial<RecipeDraftWithStyled>) => void;
};

/**
 * Pantalla de revisión compartida por la captura y las recetas pendientes.
 * El borrador es el mismo; cada flujo decide qué medio ocupa la columna
 * izquierda y qué acción ejecuta el guardado.
 */
export function RecipeReview({
  draft,
  media,
  position = null,
  busy = false,
  disabled = false,
  savedId = null,
  coverWarning = false,
  coverSkipped = 0,
  warnings = [],
  error = null,
  eyebrow,
  subtitle,
  saveLabel,
  savingLabel,
  discardLabel,
  onSave,
  onDiscard,
  onUpdate,
}: RecipeReviewProps) {
  const t = useTranslations("capture");
  const tLibrary = useTranslations("library");
  const tRecipe = useTranslations("recipe");
  const tCover = useTranslations("cover");
  const [showAllIngredients, setShowAllIngredients] = useState(false);
  const totalMinutes = activeMinutes(draft);
  const visibleIngredients = showAllIngredients
    ? draft.ingredients
    : draft.ingredients.slice(0, 8);
  const hiddenIngredients = draft.ingredients.length - visibleIngredients.length;
  const tips = draft.tips ?? [];

  function setServings(next: number) {
    onUpdate({
      servings: Math.min(50, Math.max(1, Math.trunc(next))),
      servingsEstimated: false,
    });
  }

  return (
    <div>
      <RecipeScreen
        header={
          <>
            <div className="mb-4 flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-ink-muted">
                {eyebrow ?? t("reviewTitle")}
              </p>
              <p className="text-xs text-ink-muted">
                {subtitle ?? t("reviewSubtitle")}
              </p>
              {position && position.total > 1 ? (
                <p
                  aria-live="polite"
                  className="font-mono text-[11px] uppercase tracking-[0.14em] text-ink-muted"
                >
                  {t("reviewPosition", {
                    current: position.current,
                    total: position.total,
                  })}
                </p>
              ) : null}
            </div>

            <div
              className={cn(
                "flex flex-col items-stretch gap-4 sm:flex-row sm:flex-wrap sm:items-start sm:justify-between",
                Boolean(media) && "xl:flex-col xl:items-stretch",
              )}
            >
              <h1 className="min-w-0 flex-1 font-display text-5xl leading-[1.05] tracking-[-0.03em] text-ink">
                {draft.title}
              </h1>

              <div className="flex shrink-0 flex-wrap items-start gap-2">
                <Button
                  disabled={busy || disabled}
                  onClick={onSave}
                  type="button"
                >
                  {busy
                    ? (savingLabel ?? t("reviewSaving"))
                    : (saveLabel ?? t("reviewSave"))}
                </Button>
                <Button
                  disabled={disabled}
                  onClick={onDiscard}
                  type="button"
                  variant="secondary"
                >
                  {discardLabel ?? t("reviewDiscard")}
                </Button>
              </div>
            </div>

            {coverWarning ? (
              <div
                className="mt-4 rounded-control border border-line bg-tag-amber-surface px-3 py-2 text-sm text-ink"
                role="status"
              >
                <p>{tCover("savedWithoutCover")}</p>
                {savedId ? (
                  <Link
                    className="mt-1 inline-block underline underline-offset-4"
                    href={`/recipes/${savedId}`}
                  >
                    {tCover("openSaved")}
                  </Link>
                ) : null}
              </div>
            ) : null}

            {coverSkipped > 0 ? (
              <p
                className="mt-4 rounded-control border border-line bg-tag-amber-surface px-3 py-2 text-sm text-ink"
                role="status"
              >
                {tCover("markdownSkipped", { count: coverSkipped })}
              </p>
            ) : null}

            {draft.description ? (
              <p className="mt-4 text-sm leading-relaxed text-ink-muted">
                <AnnotatedText text={draft.description} />
              </p>
            ) : null}

            {warnings.length > 0 ? (
              <div className="mt-4 space-y-2" role="status">
                {warnings.map((warning) => (
                  <p
                    className="rounded-control border border-line bg-tag-amber-surface px-3 py-2 text-sm text-ink"
                    key={warning}
                  >
                    {t(`warnings.${warning}`)}
                  </p>
                ))}
              </div>
            ) : null}

            {error ? (
              <p
                className="mt-4 rounded-control border border-accent/40 bg-accent-soft px-3 py-2 text-sm text-ink"
                role="alert"
              >
                {error.message}
              </p>
            ) : null}

            <RecipeStatBar
              activeMinutes={totalMinutes}
              cookMinutes={draft.cookMinutes}
              difficulty={draft.difficulty}
              hasNarration={Boolean(draft.styled)}
              prepMinutes={draft.prepMinutes}
              servingsControl={
                <div
                  aria-label={tRecipe("portions")}
                  className="flex items-center justify-center gap-2"
                  role="group"
                >
                  <button
                    aria-label={tRecipe("decreaseServings")}
                    className="grid size-11 place-items-center rounded-full border border-line text-lg text-ink transition-colors enabled:hover:bg-raised disabled:cursor-not-allowed disabled:opacity-40"
                    disabled={draft.servings <= 1}
                    onClick={() => setServings(draft.servings - 1)}
                    type="button"
                  >
                    −
                  </button>
                  <span
                    aria-live="polite"
                    className="min-w-8 text-center font-display text-2xl tabular-nums text-ink"
                  >
                    {draft.servings}
                  </span>
                  <button
                    aria-label={tRecipe("increaseServings")}
                    className="grid size-11 place-items-center rounded-full border border-line text-lg text-ink transition-colors enabled:hover:bg-raised disabled:cursor-not-allowed disabled:opacity-40"
                    disabled={draft.servings >= 50}
                    onClick={() => setServings(draft.servings + 1)}
                    type="button"
                  >
                    +
                  </button>
                </div>
              }
              servingsNote={
                draft.servingsEstimated ? (
                  <p className="mt-1 text-[10px] leading-tight text-ink-muted">
                    {t("reviewEstimated")}
                  </p>
                ) : null
              }
              waitMinutes={draft.waitMinutes}
            />

            <div className="mt-4 flex flex-wrap items-center gap-2">
              <Badge tone="blue">
                {t(`cookingMethod.${draft.cookingMethod}`)}
              </Badge>
              <Badge tone="neutral">
                {tLibrary(`meal.${draft.mealType}`)}
              </Badge>
              {draft.foodType ? (
                <Badge tone="neutral">
                  {tLibrary(`food.${draft.foodType}`)}
                </Badge>
              ) : null}
              {draft.isFit ? (
                <Badge tone="neutral">{tRecipe("fit")}</Badge>
              ) : null}
              {draft.mainIngredient ? (
                <Badge tone="neutral">{draft.mainIngredient}</Badge>
              ) : null}
              {draft.tags.map((tag) => (
                <Badge key={tag} tone="neutral">
                  {isRecipeTag(tag) ? tRecipe(`tag.${tag}`) : tag}
                </Badge>
              ))}
            </div>
          </>
        }
        video={media}
      >
        <MiseEnPlace compact tasks={draft.miseEnPlace} />

        <section className="mt-10">
          <h2 className="font-mono text-[11px] uppercase tracking-[0.18em] text-ink-muted">
            {tRecipe("ingredients")}
          </h2>
          <ul className="mt-3" id="review-ingredients-list">
            {visibleIngredients.map((ingredient, index) => {
              const firstStep =
                ingredient.firstStep !== null &&
                ingredient.firstStep <= draft.steps.length
                  ? ingredient.firstStep
                  : null;

              return (
                <li
                  className="flex items-baseline justify-between gap-4 border-b border-line py-2.5 last:border-0"
                  key={`${ingredient.name}-${index}`}
                >
                  <span className="text-sm text-ink">
                    <AnnotatedText
                      text={capitalizeIngredientName(ingredient.name)}
                    />
                    {firstStep ? (
                      <span className="ml-2 font-mono text-[10px] uppercase tracking-[0.08em] text-ink-muted">
                        {t("reviewStep", { step: firstStep })}
                      </span>
                    ) : null}
                  </span>
                  <span className="shrink-0 font-mono text-xs text-ink-muted">
                    {ingredient.quantity !== null ? (
                      formatQuantity(ingredient.quantity, ingredient.unit)
                    ) : (
                      <AnnotatedText
                        text={ingredient.note ?? t("reviewNoQuantity")}
                      />
                    )}
                  </span>
                </li>
              );
            })}
          </ul>

          {draft.ingredients.length > 8 ? (
            <button
              aria-controls="review-ingredients-list"
              aria-expanded={showAllIngredients}
              className="mt-3 rounded-control border border-line px-3 py-2 text-sm text-ink transition-colors hover:bg-raised"
              onClick={() => setShowAllIngredients((current) => !current)}
              type="button"
            >
              {showAllIngredients
                ? t("reviewIngredientsShowLess")
                : t("reviewIngredientsShowAll", {
                    count: hiddenIngredients,
                  })}
            </button>
          ) : null}
        </section>

        {draft.equipment.length > 0 ? (
          <section className="mt-10">
            <h2 className="font-mono text-[11px] uppercase tracking-[0.18em] text-ink-muted">
              {tRecipe("equipment")}
            </h2>
            <ul className="mt-3 flex flex-wrap gap-2">
              {draft.equipment.map((item, index) => (
                <li
                  className="inline-flex items-center gap-2 rounded-full border border-line px-3 py-1 text-sm text-ink"
                  key={`${item}-${index}`}
                >
                  {item}
                  <button
                    aria-label={t("removeEquipment", { name: item })}
                    className="text-ink-muted transition-colors hover:text-ink"
                    onClick={() =>
                      onUpdate({
                        equipment: draft.equipment.filter(
                          (_, itemIndex) => itemIndex !== index,
                        ),
                      })
                    }
                    type="button"
                  >
                    ×
                  </button>
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        <section className="mt-10">
          <h2 className="font-mono text-[11px] uppercase tracking-[0.18em] text-ink-muted">
            {tRecipe("steps")}
          </h2>
          <RecipeSteps
            showUnavailable
            steps={draft.steps}
            styled={draft.styled}
          />
        </section>

        <RecipeTips label={tRecipe("tips")} tips={tips} />

        <section className="mt-10">
          <MacroSelector
            macros={draft.macros}
            servings={draft.servings >= 1 ? draft.servings : null}
          />
          <p className="mt-2 text-xs text-ink-muted">
            {t("reviewMacrosNote")}
          </p>
        </section>
      </RecipeScreen>
    </div>
  );
}
