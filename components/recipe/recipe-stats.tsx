"use client";

import { useTranslations } from "next-intl";
import { RecipeStatBar } from "@/components/recipe/recipe-stat-bar";
import { ServingsStepper } from "@/components/recipe/servings-stepper";
import { useServings } from "@/components/recipe/servings-provider";

export function RecipeStats({
  activeMinutes,
  prepMinutes,
  cookMinutes,
  waitMinutes,
  difficulty,
  hasNarration = false,
}: {
  activeMinutes: number | null;
  prepMinutes: number | null;
  cookMinutes: number | null;
  waitMinutes: number | null;
  difficulty: string;
  hasNarration?: boolean;
}) {
  const t = useTranslations("recipe");
  const { base } = useServings();

  return (
    <RecipeStatBar
      activeMinutes={activeMinutes}
      cookMinutes={cookMinutes}
      difficulty={difficulty}
      hasNarration={hasNarration}
      prepMinutes={prepMinutes}
      servingsControl={<ServingsStepper />}
      servingsNote={
        base === null ? (
          <p className="mt-1 text-[10px] leading-tight text-ink-muted">
            {t("noServings")}
          </p>
        ) : null
      }
      waitMinutes={waitMinutes}
    />
  );
}
