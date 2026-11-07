import type { RecipeDraftWithStyled } from "@/lib/schemas/recipe";
import type {
  ExtractionStage,
  StageProgress,
} from "@/lib/ai/handler";

export type PendingPhase = "idle" | "extracting" | "review";

export type PendingErrorCode =
  | "invalid_key"
  | "quota_exceeded"
  | "rate_limited"
  | "timeout"
  | "provider_rejected"
  | "permission_denied"
  | "provider_unavailable"
  | "model_unavailable"
  | "invalid_result"
  | "no_key"
  | "invalid_draft"
  | "save_failed"
  | "discard_failed"
  | "unavailable";

export type PendingReviewState = {
  hydrated: boolean;
  hasKey: boolean;
  phase: PendingPhase;
  draft: RecipeDraftWithStyled | null;
  stage: ExtractionStage | null;
  progress: StageProgress | null;
  error: PendingErrorCode | null;
  saving: boolean;
  coverWarning: boolean;
  savedId: string | null;
  confirmingDiscard: boolean;
  discarding: boolean;
};

export type PendingReviewActions = {
  extract: () => Promise<void>;
  save: () => Promise<void>;
  discard: () => Promise<void>;
  updateDraft: (patch: Partial<RecipeDraftWithStyled>) => void;
  confirmDiscard: () => void;
  cancelDiscard: () => void;
};

export type PendingReviewResult = {
  state: PendingReviewState;
  actions: PendingReviewActions;
};
