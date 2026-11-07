"use client";

import { useLocale, useTranslations } from "next-intl";
import { useState, useSyncExternalStore } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DEFAULT_AI_PROVIDER,
  aiRequestHeaders,
  clearAiCredentials,
  maskApiKey,
  getAiCredentialsSnapshot,
  saveAiCredentials,
  subscribeAiCredentials,
  type StoredAiCredentials,
} from "@/lib/ai/credentials";
import { cn } from "@/lib/cn";

type Status = "idle" | "validating";

type AiErrorKey =
  | "errors.invalidKey"
  | "errors.quota"
  | "errors.rateLimited"
  | "errors.timeout"
  | "errors.unsupported"
  | "errors.unavailable";

type AiErrorTranslator = (key: AiErrorKey) => string;

function messageForError(code: string, t: AiErrorTranslator): string {
  switch (code) {
    case "invalid_key":
      return t("errors.invalidKey");
    case "quota_exceeded":
      return t("errors.quota");
    case "rate_limited":
      return t("errors.rateLimited");
    case "timeout":
      return t("errors.timeout");
    case "unsupported_provider":
      return t("errors.unsupported");
    default:
      return t("errors.unavailable");
  }
}

async function readErrorCode(response: Response): Promise<string> {
  try {
    const payload = (await response.json()) as { error?: unknown };
    return typeof payload.error === "string" ? payload.error : "unknown";
  } catch {
    return "unknown";
  }
}

export function AiSettings() {
  const t = useTranslations("settings.ai");
  const locale = useLocale();
  const credentials = useSyncExternalStore(
    subscribeAiCredentials,
    getAiCredentialsSnapshot,
    () => null,
  );
  const [editing, setEditing] = useState(false);
  const [apiKey, setApiKey] = useState("");
  const [status, setStatus] = useState<Status>("idle");
  const [error, setError] = useState<string | null>(null);
  const [confirmingDelete, setConfirmingDelete] = useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const trimmed = apiKey.trim();

    if (!trimmed) {
      setError(t("required"));
      return;
    }

    setError(null);
    setStatus("validating");

    try {
      const response = await fetch("/api/ai/validate", {
        method: "POST",
        headers: aiRequestHeaders({
          provider: DEFAULT_AI_PROVIDER,
          apiKey: trimmed,
        }),
      });

      if (!response.ok) {
        setError(messageForError(await readErrorCode(response), t));
        return;
      }

      const stored: StoredAiCredentials = {
        provider: DEFAULT_AI_PROVIDER,
        apiKey: trimmed,
        validatedAt: new Date().toISOString(),
      };

      saveAiCredentials(stored);
      setApiKey("");
      setEditing(false);
      setConfirmingDelete(false);
    } catch {
      setError(t("errors.unavailable"));
    } finally {
      setStatus("idle");
    }
  }

  function handleDelete() {
    clearAiCredentials();
    setConfirmingDelete(false);
    setEditing(false);
    setApiKey("");
    setError(null);
  }

  if (!credentials || editing) {
    return (
      <div>
        <div className="flex items-center justify-between gap-3">
          <h2 className="font-display text-2xl tracking-[-0.02em] text-ink">
            {t("title")}
          </h2>
          <Badge tone="neutral">{t("notConfigured")}</Badge>
        </div>

        <p className="mt-3 max-w-lg text-sm leading-relaxed text-ink-muted">
          {t("description")}
        </p>

        <a
          className="mt-3 inline-block font-mono text-xs text-tag-blue underline underline-offset-4"
          href="https://aistudio.google.com/apikey"
          rel="noreferrer"
          target="_blank"
        >
          {t("getKey")}
        </a>

        <form className="mt-6 max-w-lg space-y-4" onSubmit={handleSubmit}>
          <div className="space-y-2">
            <label
              className="block font-mono text-[11px] uppercase tracking-[0.14em] text-ink-muted"
              htmlFor="ai-key"
            >
              {t("keyLabel")}
            </label>
            <input
              aria-describedby="ai-key-hint"
              aria-invalid={error ? true : undefined}
              autoComplete="off"
              className={cn(
                "h-11 w-full rounded-control border bg-canvas px-3 font-mono text-sm text-ink placeholder:text-ink-muted/60",
                error ? "border-accent" : "border-line",
              )}
              id="ai-key"
              onChange={(event) => setApiKey(event.target.value)}
              placeholder={t("keyPlaceholder")}
              type="password"
              value={apiKey}
            />
            <p className="text-xs text-ink-muted" id="ai-key-hint">
              {t("keyHint")}
            </p>
          </div>

          {error ? (
            <p
              className="rounded-control border border-accent/40 bg-accent-soft px-3 py-2 text-sm text-ink"
              role="alert"
            >
              {error}
            </p>
          ) : null}

          <div className="flex flex-wrap gap-2">
            <Button disabled={status === "validating"} type="submit">
              {status === "validating" ? t("validating") : t("save")}
            </Button>
            {credentials ? (
              <Button
                onClick={() => {
                  setEditing(false);
                  setApiKey("");
                  setError(null);
                }}
                type="button"
                variant="ghost"
              >
                {t("cancel")}
              </Button>
            ) : null}
          </div>
        </form>
      </div>
    );
  }

  return (
    <div>
      <div className="flex items-center justify-between gap-3">
        <h2 className="font-display text-2xl tracking-[-0.02em] text-ink">
          {t("title")}
        </h2>
        <Badge tone="green">{t("configured")}</Badge>
      </div>

      <dl className="mt-6 grid gap-4 sm:grid-cols-2">
        <div>
          <dt className="font-mono text-[11px] uppercase tracking-[0.14em] text-ink-muted">
            {t("providerLabel")}
          </dt>
          <dd className="mt-1 text-sm text-ink">{t("providerName")}</dd>
        </div>
        <div>
          <dt className="font-mono text-[11px] uppercase tracking-[0.14em] text-ink-muted">
            {t("keyLabel")}
          </dt>
          <dd className="mt-1 font-mono text-sm text-ink">
            {maskApiKey(credentials.apiKey)}
          </dd>
        </div>
        <div>
          <dt className="font-mono text-[11px] uppercase tracking-[0.14em] text-ink-muted">
            {t("validatedLabel")}
          </dt>
          <dd className="mt-1 text-sm text-ink-muted">
            {new Date(credentials.validatedAt).toLocaleDateString(locale, {
              day: "2-digit",
              month: "short",
              year: "numeric",
            })}
          </dd>
        </div>
      </dl>

      {confirmingDelete ? (
        <div className="mt-6 rounded-card border border-accent/40 bg-accent-soft p-4">
          <p className="text-sm text-ink">{t("deleteConfirm")}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <Button onClick={handleDelete} size="sm" variant="danger">
              {t("deleteConfirmAction")}
            </Button>
            <Button
              onClick={() => setConfirmingDelete(false)}
              size="sm"
              variant="ghost"
            >
              {t("cancel")}
            </Button>
          </div>
        </div>
      ) : (
        <div className="mt-6 flex flex-wrap gap-2">
          <Button onClick={() => setEditing(true)} variant="secondary">
            {t("replace")}
          </Button>
          <Button onClick={() => setConfirmingDelete(true)} variant="danger">
            {t("delete")}
          </Button>
        </div>
      )}
    </div>
  );
}
