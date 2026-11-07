"use client";

import { useTranslations } from "next-intl";
import { RecipeReview } from "@/components/capture/recipe-review";
import { PendingCover } from "@/components/pending/pending-cover";
import { PendingDiscardConfirm } from "@/components/pending/pending-discard-confirm";
import { PendingHeader } from "@/components/pending/pending-header";
import { PendingProgress } from "@/components/pending/pending-progress";
import { PendingStatus } from "@/components/pending/pending-status";
import { usePendingReview } from "@/hooks/pending/use-pending-review";
import { captureErrorMessageKey } from "@/lib/capture/error-messages";
import type { PendingRecipeDetail } from "@/lib/pending/queries";
import type { CaptureErrorCode } from "@/types/capture";

export function PendingReview({ pending }: { pending: PendingRecipeDetail }) {
  const t = useTranslations("pending");
  const tCapture = useTranslations("capture");
  const tCover = useTranslations("cover");
  const { state, actions } = usePendingReview(pending);

  let errorMessage: string | null = null;

  if (state.error === "no_key") {
    errorMessage = t("noKeyBody");
  } else if (state.error === "discard_failed") {
    errorMessage = t("discardFailed");
  } else if (state.error) {
    errorMessage = tCapture(
      captureErrorMessageKey(state.error as CaptureErrorCode),
    );
  }

  if (!state.hydrated) {
    return (
      <p className="text-sm text-ink-muted" role="status">
        {t("reviewEyebrow")}
      </p>
    );
  }

  if (state.phase === "review" && state.draft) {
    return (
      <div>
        <PendingDiscardConfirm
          discarding={state.discarding}
          onCancel={actions.cancelDiscard}
          onConfirm={actions.discard}
          open={state.confirmingDiscard}
        />

        <RecipeReview
          busy={state.saving}
          coverWarning={state.coverWarning}
          disabled={state.savedId !== null}
          discardLabel={t("discardReview")}
          draft={state.draft}
          error={errorMessage ? { message: errorMessage } : null}
          eyebrow={t("reviewEyebrow")}
          media={
            <PendingCover
              coverAlt={tCover("alt", { title: pending.title })}
              coverUrl={pending.coverUrl}
            />
          }
          onDiscard={actions.confirmDiscard}
          onSave={actions.save}
          onUpdate={actions.updateDraft}
          savedId={state.savedId}
          subtitle={t("reviewSubtitle")}
        />
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-3xl">
      <PendingHeader title={pending.title} />

      {state.phase === "extracting" ? (
        <PendingProgress progress={state.progress} stage={state.stage} />
      ) : (
        <PendingStatus
          errorMessage={errorMessage}
          hasKey={state.hasKey}
          onExtract={actions.extract}
        />
      )}
    </div>
  );
}
