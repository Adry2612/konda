import { getTranslations } from "next-intl/server";
import Link from "next/link";
import { CoverImage } from "@/components/library/cover-image";
import { Badge } from "@/components/ui/badge";
import { activeMinutes } from "@/lib/recipes/time";
import { isRecipeTag } from "@/lib/recipes/tags";
import { youTubeVideoId } from "@/lib/recipes/youtube";
import { coverSources } from "@/lib/media/youtube-covers";
import type { RecipeSummary } from "@/lib/recipes/queries";

export async function RecipeCard({ recipe }: { recipe: RecipeSummary }) {
  const t = await getTranslations("library");
  const tRecipe = await getTranslations("recipe");
  const total = activeMinutes(recipe);
  const videoId = recipe.sourceUrl
    ? youTubeVideoId(recipe.sourceUrl)
    : null;
  const hasClassification =
    recipe.cookingMethod !== null ||
    recipe.mainIngredient !== null ||
    recipe.foodType !== null ||
    recipe.isFit;
  const coverSourcesList = recipe.coverUrl
    ? [recipe.coverUrl]
    : videoId
      ? coverSources(videoId, recipe.coverFrame)
      : [];

  return (
    <Link
      className="group flex min-h-40 flex-col overflow-hidden rounded-card border border-line bg-surface transition-colors hover:border-ink-muted/40"
      href={`/recipes/${recipe.id}`}
    >
      {coverSourcesList.length > 0 ? (
        <CoverImage
          alt={t("thumbnailAlt", { title: recipe.title })}
          className="border-b border-line"
          sources={coverSourcesList}
        />
      ) : null}

      <div className="flex flex-1 flex-col p-6">
        <div className="flex min-w-0 items-start justify-between gap-4">
          <h2 className="min-w-0 break-words font-display text-2xl leading-[1.15] tracking-[-0.02em] text-ink">
            {recipe.title}
          </h2>
          <span className="shrink-0 font-mono text-xs text-ink-muted">
            {total !== null ? t("cardTime", { count: total }) : "—"}
          </span>
        </div>

        <div className="mt-auto flex flex-wrap items-center gap-2 pt-6">
          <Badge tone="neutral">
            {tRecipe(`difficulty.${recipe.difficulty}`)}
          </Badge>
          {recipe.servings !== null ? (
            <Badge tone="neutral">
              {t("cardServings", { count: recipe.servings })}
            </Badge>
          ) : null}
          {hasClassification ? (
            <>
              {recipe.cookingMethod !== null ? (
                <Badge tone="blue">
                  {tRecipe(`cookingMethod.${recipe.cookingMethod}`)}
                </Badge>
              ) : null}
              {recipe.mainIngredient ? (
                <Badge tone="neutral">{recipe.mainIngredient}</Badge>
              ) : null}
              <Badge tone="neutral">
                {tRecipe(`mealType.${recipe.mealType}`)}
              </Badge>
              {recipe.foodType !== null ? (
                <Badge tone="neutral">
                  {tRecipe(`foodType.${recipe.foodType}`)}
                </Badge>
              ) : null}
              {recipe.isFit ? (
                <Badge tone="neutral">{tRecipe("fit")}</Badge>
              ) : null}
            </>
          ) : null}
          {recipe.tags.slice(0, 3).map((tag) => (
            <Badge key={tag} tone="blue">
              {isRecipeTag(tag) ? tRecipe(`tag.${tag}`) : tag}
            </Badge>
          ))}
        </div>
      </div>
    </Link>
  );
}
