import { getLocale, getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";
import { AnnotatedText } from "@/components/glossary/annotated-text";
import { CoverImage } from "@/components/library/cover-image";
import { PairingBlock } from "@/components/pairings/pairing-block";
import { CookLink } from "@/components/recipe/cook-link";
import { DetailMacros } from "@/components/recipe/detail-macros";
import { MiseEnPlace } from "@/components/recipe/mise-en-place";
import { RecipeSteps } from "@/components/chef-modes/recipe-steps";
import { RecipeScreen, RecipeVideo } from "@/components/recipe/recipe-screen";
import { RecipeStats } from "@/components/recipe/recipe-stats";
import { RecipeTips } from "@/components/recipe/recipe-tips";
import { ScaledIngredients } from "@/components/recipe/scaled-ingredients";
import { ServingsProvider } from "@/components/recipe/servings-provider";
import { Badge } from "@/components/ui/badge";
import { getRecipe } from "@/lib/recipes/queries";
import { getPairing } from "@/lib/pairings/queries";
import { isRecipeTag } from "@/lib/recipes/tags";
import { activeMinutes } from "@/lib/recipes/time";
import { videoSourceFromUrl } from "@/lib/recipes/video-source";
import { DeleteRecipeButton } from "./delete-recipe-button";

function parseServings(value: string | string[] | undefined): number | null {
  const raw = Array.isArray(value) ? value[0] : value;

  if (raw === undefined) {
    return null;
  }

  const parsed = Number(raw);

  return Number.isInteger(parsed) && parsed >= 1 && parsed <= 50
    ? parsed
    : null;
}

export default async function RecipePage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ servings?: string | string[] }>;
}) {
  const [{ id }, query] = await Promise.all([params, searchParams]);
  const [recipe, t, locale] = await Promise.all([
    getRecipe(id),
    getTranslations("recipe"),
    getLocale(),
  ]);

  if (!recipe) {
    notFound();
  }

  const pairing = await getPairing(id, locale === "en" ? "en" : "es");

  const totalMinutes = activeMinutes(recipe);
  const hasClassification =
    recipe.cookingMethod !== null ||
    recipe.mainIngredient !== null ||
    recipe.foodType !== null ||
    recipe.isFit;
  const videoSource = recipe.sourceUrl
    ? videoSourceFromUrl(recipe.sourceUrl)
    : null;
  const media = recipe.sourceUrl ? (
    <RecipeVideo
      externalLabel={t("openSource")}
      externalUrl={recipe.sourceUrl}
      poster={recipe.coverUrl}
      source={videoSource}
      title={t("videoTitle", { title: recipe.title })}
    />
  ) : recipe.coverUrl ? (
    <div className="overflow-hidden rounded-card border border-line">
      <CoverImage
        alt={t("coverAlt", { title: recipe.title })}
        sources={[recipe.coverUrl]}
      />
    </div>
  ) : null;

  return (
    <article className="mx-auto w-full max-w-[88rem] px-6 py-12">
      <ServingsProvider base={recipe.servings} initial={parseServings(query.servings)}>
        <RecipeScreen
          header={
            <>
              <div
                className={
                  videoSource
                    ? "flex flex-col items-stretch gap-4 sm:flex-row sm:flex-wrap sm:items-start sm:justify-between xl:flex-col xl:items-stretch"
                    : "flex flex-col items-stretch gap-4 sm:flex-row sm:flex-wrap sm:items-start sm:justify-between"
                }
              >
                <h1 className="min-w-0 flex-1 break-words font-display text-5xl leading-[1.05] tracking-[-0.03em] text-ink">
                  {recipe.title}
                </h1>

                <div className="flex shrink-0 flex-wrap items-start gap-2">
                  <CookLink
                    className="inline-flex h-11 items-center rounded-control bg-ink px-5 text-sm font-medium text-canvas"
                    id={recipe.id}
                    label={t("startCooking")}
                  />
                  <DeleteRecipeButton id={recipe.id} />
                </div>
              </div>

              {recipe.description ? (
                <p className="mt-4 text-sm leading-relaxed text-ink-muted">
                  <AnnotatedText text={recipe.description} />
                </p>
              ) : null}

              <RecipeStats
                activeMinutes={totalMinutes}
                cookMinutes={recipe.cookMinutes}
                difficulty={recipe.difficulty}
                hasNarration={Boolean(recipe.styled)}
                prepMinutes={recipe.prepMinutes}
                waitMinutes={recipe.waitMinutes}
              />

              {hasClassification || recipe.tags.length > 0 ? (
                <div className="mt-4 flex flex-wrap items-center gap-2">
                  {hasClassification ? (
                    <>
                      {recipe.cookingMethod !== null ? (
                        <Badge tone="blue">
                          {t(`cookingMethod.${recipe.cookingMethod}`)}
                        </Badge>
                      ) : null}
                      <Badge tone="neutral">
                        {t(`mealType.${recipe.mealType}`)}
                      </Badge>
                      {recipe.foodType !== null ? (
                        <Badge tone="neutral">
                          {t(`foodType.${recipe.foodType}`)}
                        </Badge>
                      ) : null}
                      {recipe.isFit ? (
                        <Badge tone="neutral">{t("fit")}</Badge>
                      ) : null}
                      {recipe.mainIngredient ? (
                        <Badge tone="neutral">{recipe.mainIngredient}</Badge>
                      ) : null}
                    </>
                  ) : null}
                  {recipe.tags.map((tag) => (
                    <Badge key={tag} tone="neutral">
                      {isRecipeTag(tag) ? t(`tag.${tag}`) : tag}
                    </Badge>
                  ))}
                </div>
              ) : null}
            </>
          }
          video={media}
        >
          <MiseEnPlace tasks={recipe.miseEnPlace} />

          <section className="mt-10">
            <h2 className="font-mono text-[11px] uppercase tracking-[0.18em] text-ink-muted">
              {t("ingredients")}
            </h2>
            <div className="mt-3">
              <ScaledIngredients ingredients={recipe.ingredients} />
            </div>
          </section>

          {recipe.equipment.length > 0 ? (
            <section className="mt-10">
              <h2 className="font-mono text-[11px] uppercase tracking-[0.18em] text-ink-muted">
                {t("equipment")}
              </h2>
              <ul className="mt-3 flex flex-wrap gap-2">
                {recipe.equipment.map((item) => (
                  <li
                    className="rounded-full border border-line px-3 py-1 text-sm text-ink"
                    key={item}
                  >
                    {item}
                  </li>
                ))}
              </ul>
            </section>
          ) : null}

          <section className="mt-10">
            <h2 className="font-mono text-[11px] uppercase tracking-[0.18em] text-ink-muted">
              {t("steps")}
            </h2>
            <RecipeSteps steps={recipe.steps} styled={recipe.styled} />
          </section>

          <RecipeTips label={t("tips")} tips={recipe.tips} />

          {recipe.macros ? (
            <section className="mt-10">
              <DetailMacros macros={recipe.macros} />
            </section>
          ) : null}

          <PairingBlock
            initialPairing={pairing}
            key={locale}
            recipeId={recipe.id}
          />

          <section className="mt-8">
            <h2 className="font-mono text-[11px] uppercase tracking-[0.18em] text-ink-muted">
              {t("source")}
            </h2>
            <p className="mt-2 break-all text-sm text-ink-muted">
              {recipe.sourceUrl ? (
                <a
                  className="underline underline-offset-4 hover:text-ink"
                  href={recipe.sourceUrl}
                  rel="noreferrer"
                  target="_blank"
                >
                  {t("openSource")}
                </a>
              ) : recipe.sourceKind === "youtube" ? (
                t("sourceYoutube")
              ) : (
                t("sourceText")
              )}
            </p>
          </section>
        </RecipeScreen>
      </ServingsProvider>
    </article>
  );
}
