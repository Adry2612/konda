"use client";

import { useRouter } from "next/navigation";
import { useState, useSyncExternalStore } from "react";
import {
  aiRequestHeaders,
  getAiCredentialsSnapshot,
  subscribeAiCredentials,
} from "@/lib/ai/credentials";
import type {
  ExtractionStage,
  StageProgress,
} from "@/lib/ai/handler";
import { readSseEvents } from "@/lib/capture/sse";
import type { PendingRecipeDetail } from "@/lib/pending/queries";
import { withNormalizedTips } from "@/lib/recipes/tips";
import {
  recipeDraftWithStyledSchema,
  type RecipeDraftWithStyled,
} from "@/lib/schemas/recipe";
import { saveRecipeDraft } from "@/app/(app)/recipes/new/actions";
import { discardPendingRecipe } from "@/app/(app)/recipes/pending/actions";
import type {
  PendingErrorCode,
  PendingPhase,
  PendingReviewResult,
} from "@/types/pending-review";

const subscribeToNothing = () => () => undefined;
const clientSnapshot = () => true;
const serverSnapshot = () => false;

export function usePendingReview(
  pending: PendingRecipeDetail,
): PendingReviewResult {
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
  const [phase, setPhase] = useState<PendingPhase>("idle");
  const [draft, setDraft] = useState<RecipeDraftWithStyled | null>(null);
  const [stage, setStage] = useState<ExtractionStage | null>(null);
  const [progress, setProgress] = useState<StageProgress | null>(null);
  const [error, setError] = useState<PendingErrorCode | null>(null);
  const [saving, setSaving] = useState(false);
  const [coverWarning, setCoverWarning] = useState(false);
  const [savedId, setSavedId] = useState<string | null>(null);
  const [confirmingDiscard, setConfirmingDiscard] = useState(false);
  const [discarding, setDiscarding] = useState(false);

  async function extract() {
    const stored = getAiCredentialsSnapshot();

    if (!stored) {
      setError("no_key");
      return;
    }

    setPhase("extracting");
    setError(null);
    setStage("structuring");
    setProgress(null);

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 600_000);

    try {
      const response = await fetch("/api/ai/extract", {
        method: "POST",
        headers: {
          ...aiRequestHeaders(stored),
          accept: "text/event-stream",
        },
        body: JSON.stringify({
          input: { kind: "text", text: pending.body },
        }),
        signal: controller.signal,
      });

      if (!response.ok) {
        let code = "unknown";

        try {
          const payload = (await response.json()) as { error?: unknown };
          code = typeof payload.error === "string" ? payload.error : code;
        } catch {
          // La respuesta no era JSON.
        }

        setError(normalizeErrorCode(code));
        setPhase("idle");
        return;
      }

      let recipesPayload: unknown;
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

            if (typeof data.id === "string") {
              setStage(data.id as ExtractionStage);
              setProgress(
                typeof data.part === "number" && typeof data.total === "number"
                  ? { part: data.part, total: data.total }
                  : null,
              );
            }
          } else if (event.event === "result") {
            recipesPayload = (event.data as { recipes?: unknown }).recipes;
          } else if (event.event === "error") {
            errorCode = (event.data as { error?: string }).error ?? "unknown";
          }
        }
      } else {
        const payload = (await response.json()) as {
          recipes?: unknown;
          error?: string;
        };
        recipesPayload = payload.recipes;
        errorCode = payload.error ?? null;
      }

      if (errorCode) {
        setError(normalizeErrorCode(errorCode));
        setPhase("idle");
        return;
      }

      const item = Array.isArray(recipesPayload) ? recipesPayload[0] : null;
      const parsed = item
        ? recipeDraftWithStyledSchema.safeParse(
            withNormalizedTips(item as Record<string, unknown>),
          )
        : null;

      if (!parsed?.success) {
        setError("invalid_result");
        setPhase("idle");
        return;
      }

      setDraft(parsed.data);
      setPhase("review");
    } catch {
      setError(controller.signal.aborted ? "timeout" : "unavailable");
      setPhase("idle");
    } finally {
      clearTimeout(timeout);
      setStage(null);
      setProgress(null);
    }
  }

  async function save() {
    if (!draft) {
      return;
    }

    setSaving(true);
    setError(null);
    setCoverWarning(false);

    try {
      const result = await saveRecipeDraft(draft, null, pending.id);

      if (!result.ok) {
        setError(
          result.error === "invalid_draft" ? "invalid_draft" : "save_failed",
        );
        return;
      }

      if (result.coverWarning) {
        setCoverWarning(true);
        setSavedId(result.id);
        return;
      }

      router.push(`/recipes/${result.id}`);
    } catch {
      setError("save_failed");
    } finally {
      setSaving(false);
    }
  }

  async function discard() {
    setDiscarding(true);

    try {
      const result = await discardPendingRecipe(pending.id);

      if (!result.ok) {
        setError("discard_failed");
        return;
      }

      router.push("/recipes/pending");
    } finally {
      setDiscarding(false);
    }
  }

  return {
    state: {
      hydrated,
      hasKey: Boolean(credentials),
      phase,
      draft,
      stage,
      progress,
      error,
      saving,
      coverWarning,
      savedId,
      confirmingDiscard,
      discarding,
    },
    actions: {
      extract,
      save,
      discard,
      updateDraft: (patch) =>
        setDraft((current) => (current ? { ...current, ...patch } : current)),
      confirmDiscard: () => setConfirmingDiscard(true),
      cancelDiscard: () => setConfirmingDiscard(false),
    },
  };
}

const KNOWN_PENDING_ERRORS: PendingErrorCode[] = [
  "invalid_key",
  "quota_exceeded",
  "rate_limited",
  "timeout",
  "provider_rejected",
  "permission_denied",
  "provider_unavailable",
  "model_unavailable",
  "invalid_result",
];

function normalizeErrorCode(code: string): PendingErrorCode {
  return KNOWN_PENDING_ERRORS.includes(code as PendingErrorCode)
    ? (code as PendingErrorCode)
    : "unavailable";
}
