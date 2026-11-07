"use client";

import { useSyncExternalStore } from "react";
import { useTranslations } from "next-intl";
import { NarratedStep } from "@/components/chef-modes/narrated-step";
import { AnnotatedText } from "@/components/glossary/annotated-text";
import { StepTemperatures } from "@/components/recipe/step-temperatures";
import {
  getChefModeSnapshot,
  subscribeChefMode,
} from "@/lib/chef-modes/preference";
import { formatStepDuration } from "@/lib/recipes/time";
import type { RecipeTemperature, StyledRecipe } from "@/lib/schemas/recipe";

type Step = {
  id?: string;
  instruction: string;
  durationSeconds: number | null;
  temperatures?: RecipeTemperature[];
};

/**
 * Pasos de la receta que cambian a la narración cuando el modo está activo.
 * Con el modo desactivado se renderiza exactamente el texto original.
 */
export function RecipeSteps({
  steps,
  styled,
  showUnavailable = false,
}: {
  steps: Step[];
  styled: StyledRecipe | null;
  showUnavailable?: boolean;
}) {
  const t = useTranslations("chefModes");
  const mode = useSyncExternalStore(
    subscribeChefMode,
    getChefModeSnapshot,
    () => null,
  );
  const active = mode === "bear" && styled !== null;

  return (
    <>
      {showUnavailable && mode === "bear" && styled === null ? (
        <p
          className="mt-3 rounded-control border border-line bg-raised px-3 py-2 text-sm text-ink-muted"
          role="status"
        >
          {t("narrationUnavailable")}
        </p>
      ) : null}

      <ol className="mt-3 space-y-4">
        {steps.map((step, index) => {
          const styledStep = active ? styled.steps[index] : null;

          return (
            <li
              className="flex gap-3"
              key={step.id ?? `${index}-${step.instruction}`}
            >
              <span className="mt-0.5 font-mono text-xs text-accent-ink">
                {String(index + 1).padStart(2, "0")}
              </span>
              <div className="min-w-0">
                {styledStep ? (
                  <NarratedStep
                    mode="bear"
                    original={step.instruction}
                    styled={styledStep}
                  />
                ) : (
                  <p className="text-sm leading-relaxed text-ink">
                    <AnnotatedText text={step.instruction} />
                  </p>
                )}
                {step.durationSeconds ? (
                  <p className="mt-1 font-mono text-[11px] text-ink-muted">
                    {formatStepDuration(step.durationSeconds)}
                  </p>
                ) : null}
                <StepTemperatures temperatures={step.temperatures} />
              </div>
            </li>
          );
        })}
      </ol>

      {active ? (
        <div className="mt-5 border-t border-line pt-4">
          <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-ink-muted">
            {t("closingLabel")}
          </p>
          <p className="mt-1 text-sm leading-relaxed text-ink">
            {styled.closing}
          </p>
        </div>
      ) : null}
    </>
  );
}
