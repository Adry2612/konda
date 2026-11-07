"use client";

import { useTranslations } from "next-intl";
import { useSyncExternalStore } from "react";
import { ServiceComplete } from "@/components/cooking/service-complete";
import { ServiceExitDialog } from "@/components/cooking/service-exit-dialog";
import { ServiceHeader } from "@/components/cooking/service-header";
import { ServiceMise } from "@/components/cooking/service-mise";
import { ServiceProgress } from "@/components/cooking/service-progress";
import { ServiceStep } from "@/components/cooking/service-step";
import { ServiceTimer } from "@/components/cooking/service-timer";
import { Button } from "@/components/ui/button";
import { useServiceMode } from "@/hooks/cooking/use-service-mode";
import { formatCookingTime } from "@/lib/cooking/format-time";
import type { CookingRecipe } from "@/types/service-mode";

export type { CookingRecipe } from "@/types/service-mode";

const subscribeToNothing = () => () => undefined;
const clientSnapshot = () => true;
const serverSnapshot = () => false;

export function ServiceMode({ recipe }: { recipe: CookingRecipe }) {
  const hydrated = useSyncExternalStore(
    subscribeToNothing,
    clientSnapshot,
    serverSnapshot,
  );

  if (!hydrated) {
    return <div aria-hidden="true" className="min-h-dvh bg-canvas" />;
  }

  return <ServiceModeView recipe={recipe} />;
}

function ServiceModeView({ recipe }: { recipe: CookingRecipe }) {
  const t = useTranslations("cook");
  const { state, actions } = useServiceMode(recipe);

  if (state.completed) {
    return (
      <ServiceComplete
        onBack={actions.backToRecipe}
        onRepeat={actions.repeat}
      />
    );
  }

  const current = state.session.stepIndex + 1;

  return (
    <div className="flex min-h-dvh flex-col bg-canvas">
      <ServiceHeader
        current={current}
        onExit={actions.openExit}
        title={recipe.title}
        total={recipe.steps.length}
      />

      <div className="mx-auto grid w-full max-w-5xl flex-1 gap-10 px-6 py-10 lg:grid-cols-[1.2fr_0.8fr]">
        <main>
          <ServiceProgress current={current} total={recipe.steps.length} />
          <ServiceStep step={state.step} styledStep={state.styledStep} />

          {state.timer ? (
            <ServiceTimer
              finished={state.alertStep === state.step.id}
              notStarted={state.timer.remainingMs === state.timer.durationMs}
              onPause={actions.pauseTimer}
              onReset={actions.resetTimer}
              onStart={actions.startTimer}
              remaining={formatCookingTime(state.timerRemainingMs)}
              running={state.timer.running}
            />
          ) : null}

          <div className="mt-10 flex flex-wrap gap-2">
            <Button
              disabled={state.session.stepIndex === 0}
              onClick={() => actions.goTo(state.session.stepIndex - 1)}
              type="button"
              variant="secondary"
            >
              {t("prev")}
            </Button>

            {state.isLastStep ? (
              <Button onClick={actions.finish} type="button">
                {t("finish")}
              </Button>
            ) : (
              <Button
                onClick={() => actions.goTo(state.session.stepIndex + 1)}
                type="button"
              >
                {t("next")}
              </Button>
            )}
          </div>
        </main>

        <ServiceMise
          adjusted={state.adjusted}
          onToggleEquipment={actions.toggleEquipment}
          onToggleIngredient={actions.toggleIngredient}
          recipe={recipe}
          session={state.session}
        />
      </div>

      <ServiceExitDialog
        onCancel={actions.closeExit}
        onDiscard={() => actions.leave(true)}
        onKeep={() => actions.leave(false)}
        open={state.exitOpen}
      />
    </div>
  );
}
