"use client";

import { NarratedStep } from "@/components/chef-modes/narrated-step";
import { StepTemperatures } from "@/components/recipe/step-temperatures";
import type {
  CookingStep,
  StyledCookingStep,
} from "@/types/service-mode";

export function ServiceStep({
  step,
  styledStep,
}: {
  step: CookingStep;
  styledStep: StyledCookingStep | null;
}) {
  return (
    <>
      {styledStep ? (
        <NarratedStep
          instructionClassName="mt-4 font-display text-4xl leading-[1.15] tracking-[-0.02em] text-ink"
          mode="bear"
          original={step.instruction}
          styled={styledStep}
        />
      ) : (
        <p className="mt-4 font-display text-4xl leading-[1.15] tracking-[-0.02em] text-ink">
          {step.instruction}
        </p>
      )}

      <StepTemperatures temperatures={step.temperatures} />
    </>
  );
}
