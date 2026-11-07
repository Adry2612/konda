"use client";

import { useTranslations } from "next-intl";
import { CaptureDone } from "@/components/capture/capture-done";
import { CaptureIntro } from "@/components/capture/capture-intro";
import { CaptureReviewMedia } from "@/components/capture/capture-review-media";
import { CaptureStage } from "@/components/capture/capture-stage";
import { ExtractionProgress } from "@/components/capture/extraction-progress";
import { RecipeReview } from "@/components/capture/recipe-review";
import { SourceTicket } from "@/components/capture/source-ticket";
import { useCaptureFlow } from "@/hooks/capture/use-capture-flow";
import { captureErrorMessageKey } from "@/lib/capture/error-messages";

export function CaptureFlow({ pendingCount = 0 }: { pendingCount?: number }) {
  const t = useTranslations("capture");
  const tCover = useTranslations("cover");
  const tRecipe = useTranslations("recipe");
  const { state, actions } = useCaptureFlow();

  const error = state.error
    ? {
        message: t(captureErrorMessageKey(state.error.code)),
        action: state.error.action,
      }
    : null;

  if (!state.hydrated) {
    return (
      <div className="mx-auto w-full max-w-5xl">
        <CaptureStage
          intro={<CaptureIntro />}
          ticket={
            <div
              aria-hidden="true"
              className="h-72 rounded-card border border-line bg-surface"
            />
          }
        />
      </div>
    );
  }

  if (state.stage === "review" && state.currentDraft && state.review) {
    const draft = state.currentDraft;
    const hasNext = state.review.index + 1 < state.review.drafts.length;

    return (
      <RecipeReview
        busy={state.busy === "saving"}
        coverWarning={state.coverWarning}
        coverSkipped={state.coverSkipped}
        disabled={state.savedId !== null}
        discardLabel={hasNext ? t("reviewDiscardNext") : t("reviewDiscard")}
        draft={draft}
        error={error}
        media={
          <CaptureReviewMedia
            coverAlt={tCover("alt", { title: draft.title })}
            draft={draft}
            externalLabel={tRecipe("openSource")}
            videoTitle={t("reviewVideoTitle", { title: draft.title })}
          />
        }
        onDiscard={actions.discard}
        onSave={actions.save}
        onUpdate={actions.updateDraft}
        position={{
          current: state.review.index + 1,
          total: state.review.drafts.length,
        }}
        savedId={state.savedId}
        saveLabel={hasNext ? t("reviewSaveNext") : t("reviewSave")}
        warnings={state.warnings}
      />
    );
  }

  if (state.stage === "done" && state.review) {
    return (
      <CaptureDone
        discarded={state.review.discarded}
        onReset={actions.reset}
        saved={state.review.saved}
      />
    );
  }

  if (state.busy === "extracting") {
    return (
      <div className="mx-auto w-full max-w-5xl">
        <CaptureIntro />
        <div className="mt-8">
          <ExtractionProgress
            className="mx-auto max-w-3xl"
            progress={state.extractionProgress}
            stage={state.extractionStage}
          />
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-5xl">
      <CaptureStage
        intro={<CaptureIntro />}
        ticket={
          <SourceTicket
            busy={state.busy}
            canRetry={Boolean(state.lastInput)}
            duplicate={state.duplicate}
            error={error}
            hasKey={state.hasKey}
            importBusy={state.importBusy}
            importError={state.importError}
            importResult={state.importResult}
            mode={state.sourceMode}
            onContinueAnyway={actions.continueAnyway}
            onMarkdownFiles={actions.importFiles}
            onModeChange={actions.setMode}
            onRetry={actions.retry}
            onSubmit={actions.submit}
            onTextChange={actions.setText}
            onUrlChange={actions.setUrl}
            onUseText={actions.useText}
            pendingCount={pendingCount}
            text={state.text}
            url={state.url}
          />
        }
      />
    </div>
  );
}
