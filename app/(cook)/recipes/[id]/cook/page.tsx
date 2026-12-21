import { getTranslations } from "next-intl/server";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getRecipe } from "@/lib/recipes/queries";
import { scaleIngredient, servingsFactor } from "@/lib/recipes/scale";
import { ServiceMode, type CookingRecipe } from "./service-mode";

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

export default async function CookPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ servings?: string | string[] }>;
}) {
  const [{ id }, query] = await Promise.all([params, searchParams]);
  const [recipe, t] = await Promise.all([
    getRecipe(id),
    getTranslations("cook"),
  ]);

  if (!recipe) {
    notFound();
  }

  if (recipe.steps.length === 0) {
    return (
      <div className="mx-auto flex min-h-dvh w-full max-w-2xl flex-col justify-center px-6 py-16">
        <h1 className="font-display text-4xl leading-[1.1] tracking-[-0.03em] text-ink">
          {t("incompleteTitle")}
        </h1>
        <p className="mt-4 text-sm leading-relaxed text-ink-muted">
          {t("incompleteBody")}
        </p>
        <Link
          className="mt-6 inline-flex h-11 w-fit items-center rounded-control bg-ink px-5 text-sm font-medium text-canvas"
          href={`/recipes/${recipe.id}`}
        >
          {t("backToRecipe")}
        </Link>
      </div>
    );
  }

  const chosenServings = parseServings(query.servings);
  const baseServings = recipe.servings;
  const servings =
    chosenServings !== null && baseServings !== null
      ? chosenServings
      : baseServings;
  const factor = servingsFactor(servings, baseServings);

  const cookingRecipe: CookingRecipe = {
    id: recipe.id,
    title: recipe.title,
    servings,
    baseServings,
    equipment: recipe.equipment,
    ingredients: recipe.ingredients.map((ingredient) => {
      const scaled = scaleIngredient(ingredient, factor);

      return {
        id: ingredient.id,
        name: ingredient.name,
        quantity: scaled.quantity,
        unit: scaled.unit,
        note: ingredient.note,
      };
    }),
    steps: recipe.steps.map((step) => ({
      id: step.id,
      instruction: step.instruction,
      durationSeconds: step.durationSeconds,
      startSeconds: step.startSeconds,
      temperatures: step.temperatures,
    })),
    styled: recipe.styled,
  };

  return <ServiceMode recipe={cookingRecipe} />;
}
