import type { ExtractInput } from "@/lib/ai/types";
import type {
  ExtractionStage,
  ExtractionWarning,
  StageProgress,
} from "@/lib/ai/handler";
import type { RecipeDraftWithStyled } from "@/lib/schemas/recipe";
import type {
  ImportedPendingRecipe,
  ImportMarkdownResult,
} from "@/app/(app)/recipes/new/import-actions";

export type SourceMode = "url" | "text";

export type CaptureStage = "capture" | "review" | "done";

export type CaptureBusy = "idle" | "checking" | "extracting" | "saving";

export type CaptureErrorCode =
  | "invalid_key"
  | "quota_exceeded"
  | "rate_limited"
  | "timeout"
  | "provider_rejected"
  | "permission_denied"
  | "youtube_unavailable"
  | "youtube_rate_limited"
  | "transcriber_missing"
  | "video_unavailable"
  | "social_login_required"
  | "social_unavailable"
  | "media_unavailable"
  | "transcription_failed"
  | "transcription_empty"
  | "provider_unavailable"
  | "model_unavailable"
  | "invalid_result"
  | "unavailable"
  | "empty_url"
  | "invalid_url"
  | "unsupported_url"
  | "text_too_short"
  | "no_key"
  | "invalid_draft"
  | "save_failed";

export type CaptureError = {
  code: CaptureErrorCode;
  action?: "settings" | "text";
};

export type CaptureDuplicate = {
  id: string;
  title: string;
};

export type CaptureDraft = RecipeDraftWithStyled;

export type CaptureReviewQueue = {
  drafts: CaptureDraft[];
  index: number;
  saved: number;
  discarded: number;
};

export type CapturePending = ImportedPendingRecipe | null;

export type CaptureFlowState = {
  hydrated: boolean;
  hasKey: boolean;
  stage: CaptureStage;
  sourceMode: SourceMode;
  url: string;
  text: string;
  busy: CaptureBusy;
  error: CaptureError | null;
  duplicate: CaptureDuplicate | null;
  pendingInput: ExtractInput | null;
  lastInput: ExtractInput | null;
  extractionStage: ExtractionStage | null;
  extractionProgress: StageProgress | null;
  review: CaptureReviewQueue | null;
  currentDraft: CaptureDraft | null;
  pendingQueue: CapturePending[];
  warnings: ExtractionWarning[];
  coverWarning: boolean;
  savedId: string | null;
  importBusy: boolean;
  importResult: ImportMarkdownResult | null;
  importError: string | null;
  coverSkipped: number;
};

export type CaptureFlowActions = {
  setMode: (mode: SourceMode) => void;
  setUrl: (value: string) => void;
  setText: (value: string) => void;
  submit: (event: React.FormEvent<HTMLFormElement>) => Promise<void>;
  retry: () => void;
  useText: () => void;
  continueAnyway: () => void;
  importFiles: (files: File[]) => Promise<void>;
  updateDraft: (patch: Partial<CaptureDraft>) => void;
  save: () => Promise<void>;
  discard: () => Promise<void>;
  reset: () => void;
};

export type CaptureFlowResult = {
  state: CaptureFlowState;
  actions: CaptureFlowActions;
};
