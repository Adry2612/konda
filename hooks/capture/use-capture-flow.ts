"use client";

import { useRouter } from "next/navigation";
import { useState, useSyncExternalStore } from "react";
import { classifySource } from "@/lib/ingestion/source";
import type { ExtractInput } from "@/lib/ai/types";
import type {
  ExtractionStage,
  ExtractionWarning,
  StageProgress,
} from "@/lib/ai/handler";
import {
  aiRequestHeaders,
  getAiCredentialsSnapshot,
  subscribeAiCredentials,
} from "@/lib/ai/credentials";
import { readSseEvents } from "@/lib/capture/sse";
import {
  chefModeRequestHeaders,
  readChefMode,
} from "@/lib/chef-modes/preference";
import { MAX_MARKDOWN_BYTES } from "@/lib/markdown/limits";
import { normalizeRecipeTitle } from "@/lib/recipes/merge";
import { withNormalizedTips } from "@/lib/recipes/tips";
import {
  recipeDraftWithStyledSchema,
  type RecipeDraftWithStyled,
} from "@/lib/schemas/recipe";
import type {
  SourceClassification,
  SourceInputMode,
} from "@/lib/ingestion/source";
import type {
  CaptureBusy,
  CaptureDraft,
  CaptureError,
  CaptureErrorCode,
  CaptureFlowResult,
  CaptureReviewQueue,
} from "@/types/capture";
import {
  findDuplicateRecipe,
  saveRecipeDraft,
  type DuplicateRecipe,
} from "@/app/(app)/recipes/new/actions";
import {
  importMarkdownFile,
  type ImportedPendingRecipe,
  type ImportMarkdownResult,
} from "@/app/(app)/recipes/new/import-actions";
import { discardPendingRecipe } from "@/app/(app)/recipes/pending/actions";

const EXTRACTION_STAGES: ExtractionStage[] = [
  "captions",
  "description",
  "transcribing",
  "video",
  "structuring",
  "validating",
];

const subscribeToNothing = () => () => undefined;
const clientSnapshot = () => true;
const serverSnapshot = () => false;

const CLASSIFY_ERROR_CODES: Record<
  Extract<SourceClassification, { kind: "invalid" }>["reason"],
  CaptureErrorCode
> = {
  empty: "empty_url",
  not_url: "invalid_url",
  unsupported_url: "unsupported_url",
  too_short: "text_too_short",
};

function toExtractInput(
  classification: Extract<
    SourceClassification,
    { kind: "text" | "youtube" | "social" }
  >,
): ExtractInput {
  if (classification.kind === "youtube") {
    return { kind: "youtube", url: classification.url };
  }

  if (classification.kind === "social") {
    return {
      kind: "social",
      platform: classification.platform,
      url: classification.url,
    };
  }

  return { kind: "text", text: classification.text };
}

function errorForCode(
  code: string,
  inputKind?: "youtube" | "social" | "text",
): CaptureError {
  switch (code) {
    case "invalid_key":
      return { code, action: "settings" };
    case "youtube_unavailable":
    case "youtube_rate_limited":
    case "transcriber_missing":
    case "video_unavailable":
    case "social_login_required":
    case "social_unavailable":
    case "media_unavailable":
    case "transcription_failed":
    case "transcription_empty":
      return { code, action: "text" };
    case "quota_exceeded":
    case "rate_limited":
    case "timeout":
    case "provider_rejected":
    case "provider_unavailable":
    case "model_unavailable":
    case "invalid_result":
      return { code };
    case "permission_denied":
      return {
        code,
        action: inputKind === "text" ? "settings" : "text",
      };
    default:
      return { code: "unavailable" };
  }
}

export function useCaptureFlow(): CaptureFlowResult {
  const router = useRouter();
  const credentials = useSyncExternalStore(
    subscribeAiCredentials,
    getAiCredentialsSnapshot,
    () => null,
  );
  const hydrated = useSyncExternalStore(
    subscribeToNothing,
    clientSnapshot,
    serverSnapshot,
  );

  const [stage, setStage] = useState<"capture" | "review" | "done">("capture");
  const [sourceMode, setSourceMode] = useState<SourceInputMode>("url");
  const [url, setUrl] = useState("");
  const [text, setText] = useState("");
  const [importedText, setImportedText] = useState("");
  const [busy, setBusy] = useState<CaptureBusy>("idle");
  const [error, setError] = useState<CaptureError | null>(null);
  const [duplicate, setDuplicate] = useState<DuplicateRecipe | null>(null);
  const [pendingInput, setPendingInput] = useState<ExtractInput | null>(null);
  const [lastInput, setLastInput] = useState<ExtractInput | null>(null);
  const [extractionStage, setExtractionStage] =
    useState<ExtractionStage | null>(null);
  const [extractionProgress, setExtractionProgress] =
    useState<StageProgress | null>(null);
  const [review, setReview] = useState<CaptureReviewQueue | null>(null);
  const [pendingQueue, setPendingQueue] = useState<
    Array<ImportedPendingRecipe | null>
  >([]);
  const [warnings, setWarnings] = useState<ExtractionWarning[]>([]);
  const [coverWarning, setCoverWarning] = useState(false);
  const [savedId, setSavedId] = useState<string | null>(null);
  const [importBusy, setImportBusy] = useState(false);
  const [importResult, setImportResult] =
    useState<ImportMarkdownResult | null>(null);
  const [coverSkipped, setCoverSkipped] = useState(0);
  const [importError, setImportError] = useState<string | null>(null);

  async function readErrorCode(response: Response): Promise<string> {
    try {
      const payload = (await response.json()) as { error?: unknown };
      return typeof payload.error === "string" ? payload.error : "unknown";
    } catch {
      return "unknown";
    }
  }

  async function runExtraction(
    input: ExtractInput,
    pendingItems: ImportedPendingRecipe[] = [],
  ) {
    const stored = getAiCredentialsSnapshot();

    if (!stored) {
      setError({ code: "no_key", action: "settings" });
      return;
    }

    setBusy("extracting");
    setError(null);
    setDuplicate(null);
    setCoverWarning(false);
    setSavedId(null);
    setLastInput(input);
    setExtractionStage(input.kind === "text" ? "structuring" : "captions");

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 600_000);

    try {
      const response = await fetch("/api/ai/extract", {
        method: "POST",
        headers: {
          ...aiRequestHeaders(stored),
          ...chefModeRequestHeaders(readChefMode()),
          accept: "text/event-stream",
        },
        body: JSON.stringify({ input }),
        signal: controller.signal,
      });

      if (!response.ok) {
        setError(
          errorForCode(
            await readErrorCode(response),
            input.kind === "text" ? "text" : input.kind,
          ),
        );
        return;
      }

      let recipesPayload: unknown;
      let warningPayload: unknown = [];
      let errorCode: string | null = null;
      const contentType = response.headers.get("content-type") ?? "";

      if (response.body && contentType.includes("text/event-stream")) {
        for await (const event of readSseEvents(response.body)) {
          if (event.event === "stage") {
            const data = event.data as {
              id?: unknown;
              part?: unknown;
              total?: unknown;
            };

            if (
              typeof data.id === "string" &&
              EXTRACTION_STAGES.includes(data.id as ExtractionStage)
            ) {
              setExtractionStage(data.id as ExtractionStage);
              setExtractionProgress(
                typeof data.part === "number" && typeof data.total === "number"
                  ? { part: data.part, total: data.total }
                  : null,
              );
            }
          } else if (event.event === "result") {
            const data = event.data as {
              recipes?: unknown;
              warnings?: unknown;
            };

            recipesPayload = data.recipes;
            warningPayload = data.warnings ?? [];
          } else if (event.event === "error") {
            errorCode = (event.data as { error?: string }).error ?? "unknown";
          }
        }
      } else {
        const payload = (await response.json()) as {
          recipes?: unknown;
          warnings?: unknown;
          error?: string;
        };

        recipesPayload = payload.recipes;
        warningPayload = payload.warnings ?? [];
        errorCode = payload.error ?? null;
      }

      if (errorCode) {
        setError(
          errorForCode(
            errorCode,
            input.kind === "text" ? "text" : input.kind,
          ),
        );
        return;
      }

      if (!Array.isArray(recipesPayload) || recipesPayload.length === 0) {
        setError({ code: "invalid_result" });
        return;
      }

      const drafts: CaptureDraft[] = [];

      for (const item of recipesPayload) {
        const parsed = recipeDraftWithStyledSchema.safeParse(
          withNormalizedTips(item as Record<string, unknown>),
        );

        if (parsed.success) {
          drafts.push(parsed.data);
        }
      }

      if (drafts.length === 0) {
        setError({ code: "invalid_result" });
        return;
      }

      setWarnings(
        Array.isArray(warningPayload)
          ? warningPayload.filter(
              (warning): warning is ExtractionWarning =>
                warning === "partial" || warning === "truncated",
            )
          : [],
      );
      const usedPending = new Set<number>();
      const matchedPending = drafts.map((draft, index) => {
        const normalizedTitle = normalizeRecipeTitle(draft.title);
        let pendingIndex = pendingItems.findIndex(
          (item, itemIndex) =>
            !usedPending.has(itemIndex) &&
            normalizeRecipeTitle(item.title) === normalizedTitle,
        );

        if (
          pendingIndex === -1 &&
          pendingItems[index] &&
          !usedPending.has(index)
        ) {
          pendingIndex = index;
        }

        if (pendingIndex === -1) {
          return null;
        }

        usedPending.add(pendingIndex);

        return pendingItems[pendingIndex];
      });
      const draftsWithCovers = drafts.map((draft, index) => {
        const coverUrl = matchedPending[index]?.coverUrl;

        return coverUrl ? { ...draft, sourceThumbnailUrl: coverUrl } : draft;
      });

      setPendingQueue(matchedPending);
      setReview({
        drafts: draftsWithCovers,
        index: 0,
        saved: 0,
        discarded: 0,
      });
      setStage("review");
    } catch {
      setError({
        code: controller.signal.aborted ? "timeout" : "unavailable",
      });
    } finally {
      clearTimeout(timeout);
      setBusy("idle");
      setPendingInput(null);
      setExtractionStage(null);
      setExtractionProgress(null);
    }
  }

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setDuplicate(null);
    setError(null);
    setCoverSkipped(0);

    const classification = classifySource(
      sourceMode === "url" ? url : importedText || text,
      sourceMode,
    );

    if (classification.kind === "invalid") {
      setError({ code: CLASSIFY_ERROR_CODES[classification.reason] });
      return;
    }

    const input: ExtractInput = toExtractInput(classification);

    if (input.kind !== "text") {
      setBusy("checking");

      try {
        const existing = await findDuplicateRecipe(input.url);

        if (existing) {
          setDuplicate(existing);
          setPendingInput(input);
          return;
        }
      } finally {
        setBusy("idle");
      }
    }

    await runExtraction(input);
  }

  async function importFiles(files: File[]) {
    setImportBusy(true);
    setImportResult(null);
    setImportError(null);
    setImportedText("");

    let imported = 0;
    let skipped = 0;
    let imagesSkipped = 0;
    let coversRecovered = 0;
    let truncated = false;
    let failure: string | null = null;
    const pendingItems: ImportedPendingRecipe[] = [];

    for (const file of files) {
      if (!/\.(md|markdown)$/i.test(file.name)) {
        failure = "invalid_file";
        continue;
      }

      if (file.size > MAX_MARKDOWN_BYTES) {
        failure = "too_large";
        continue;
      }

      let fileText: string;

      try {
        fileText = await file.text();
      } catch {
        failure = "read_failed";
        continue;
      }

      const result = await importMarkdownFile({
        fileName: file.name,
        text: fileText,
      });

      if (!result.ok) {
        failure = result.error;
        continue;
      }

      imported += result.imported;
      skipped += result.skipped;
      imagesSkipped += result.imagesSkipped;
      coversRecovered += result.coversRecovered;
      truncated = truncated || result.truncated;
      pendingItems.push(...result.items);
    }

    if (failure) {
      setImportError(failure);
    }

    if (imported > 0 || skipped > 0 || !failure) {
      setImportResult({
        ok: true,
        imported,
        skipped,
        imagesSkipped,
        coversRecovered,
        truncated,
        items: pendingItems,
      });
    }

    setImportBusy(false);
    router.refresh();
    setCoverSkipped(imagesSkipped);

    const extractionText = pendingItems
      .map((item) => item.body)
      .join("\n\n---\n\n");

    if (extractionText.trim()) {
      setSourceMode("text");
      setImportedText(extractionText);

      if (!text.trim()) {
        setText(extractionText);
      }
    }

    if (extractionText.trim().length >= 20) {
      void runExtraction(
        { kind: "text", text: extractionText },
        pendingItems,
      );
    }
  }

  function advance(queue: CaptureReviewQueue) {
    if (queue.index >= queue.drafts.length) {
      setReview(queue);
      setStage("done");
      return;
    }

    setReview(queue);
  }

  function reset() {
    setReview(null);
    setPendingQueue([]);
    setImportedText("");
    setCoverSkipped(0);
    setWarnings([]);
    setCoverWarning(false);
    setSavedId(null);
    setStage("capture");
    setError(null);
  }

  function updateDraft(patch: Partial<RecipeDraftWithStyled>) {
    setReview((current) =>
      current
        ? {
            ...current,
            drafts: current.drafts.map((item, index) =>
              index === current.index ? { ...item, ...patch } : item,
            ),
          }
        : current,
    );
  }

  async function save() {
    if (!review || !currentDraft) {
      return;
    }

    setBusy("saving");
    setError(null);
    setCoverWarning(false);

    const pendingId = pendingQueue[review.index]?.id ?? null;

    try {
      const result = await saveRecipeDraft(currentDraft, null, pendingId);

      if (!result.ok) {
        setError({
          code:
            result.error === "invalid_draft"
              ? "invalid_draft"
              : "save_failed",
        });
        return;
      }

      if (result.coverWarning) {
        setCoverWarning(true);
      }

      if (review.drafts.length === 1) {
        if (result.coverWarning) {
          setSavedId(result.id);
          return;
        }

        router.push(`/recipes/${result.id}`);
        return;
      }

      advance({
        ...review,
        index: review.index + 1,
        saved: review.saved + 1,
      });
    } catch {
      setError({ code: "save_failed" });
    } finally {
      setBusy("idle");
    }
  }

  async function discard() {
    if (!review) {
      return;
    }

    setError(null);

    const pendingId = pendingQueue[review.index]?.id;

    if (pendingId) {
      const result = await discardPendingRecipe(pendingId);

      if (!result.ok) {
        setError({ code: "save_failed" });
        return;
      }
    }

    if (review.drafts.length === 1) {
      reset();
      return;
    }

    advance({
      ...review,
      index: review.index + 1,
      discarded: review.discarded + 1,
    });
  }

  function retry() {
    if (lastInput) {
      void runExtraction(lastInput);
    }
  }

  function useText() {
    setSourceMode("text");
    setError(null);
  }

  function continueAnyway() {
    if (pendingInput) {
      void runExtraction(pendingInput);
    }
  }

  function setMode(mode: SourceInputMode) {
    setSourceMode(mode);
    setError(null);
    setDuplicate(null);
  }

  function changeText(value: string) {
    setText(value);
    setImportedText("");
  }

  const currentDraft = review ? (review.drafts[review.index] ?? null) : null;

  return {
    state: {
      hydrated,
      hasKey: Boolean(credentials),
      stage,
      sourceMode,
      url,
      text,
      busy,
      error,
      duplicate,
      pendingInput,
      lastInput,
      extractionStage,
      extractionProgress,
      review,
      currentDraft,
      pendingQueue,
      warnings,
      coverWarning,
      savedId,
      importBusy,
      importResult,
      importError,
      coverSkipped,
    },
    actions: {
      setMode,
      setUrl,
      setText: changeText,
      submit,
      retry,
      useText,
      continueAnyway,
      importFiles,
      updateDraft,
      save,
      discard,
      reset,
    },
  };
}
