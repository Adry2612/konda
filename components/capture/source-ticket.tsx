"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { MarkdownImport } from "@/components/capture/markdown-import";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/cn";
import type { ImportMarkdownResult } from "@/app/(app)/recipes/new/import-actions";

export type SourceMode = "url" | "text";

export type TicketError = {
  message: string;
  action?: "settings" | "text";
};

export type TicketDuplicate = {
  id: string;
  title: string;
};

export type SourceTicketProps = {
  mode: SourceMode;
  url: string;
  text: string;
  error: TicketError | null;
  duplicate: TicketDuplicate | null;
  busy: "idle" | "checking" | "extracting" | "saving";
  hasKey: boolean;
  canRetry: boolean;
  onModeChange: (mode: SourceMode) => void;
  onUrlChange: (value: string) => void;
  onTextChange: (value: string) => void;
  onSubmit: (event: React.FormEvent<HTMLFormElement>) => void;
  onRetry: () => void;
  onUseText: () => void;
  onContinueAnyway: () => void;
  importBusy: boolean;
  importError: string | null;
  importResult: ImportMarkdownResult | null;
  onMarkdownFiles: (files: File[]) => void;
  pendingCount: number;
};

function NoKeyNote() {
  const t = useTranslations("capture");

  return (
    <div role="status">
      <p className="font-display text-2xl leading-tight tracking-[-0.02em] text-ink">
        {t("noKeyTitle")}
      </p>
      <p className="mt-3 max-w-lg text-sm leading-relaxed text-ink-muted">
        {t("noKeyBody")}
      </p>
      <Link
        className="mt-5 inline-flex h-11 items-center rounded-control bg-ink px-5 text-sm font-medium text-canvas transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-canvas"
        href="/settings"
      >
        {t("noKeyAction")}
      </Link>
    </div>
  );
}

function ErrorNote({
  error,
  canRetry,
  onRetry,
  onUseText,
}: {
  error: TicketError;
  canRetry: boolean;
  onRetry: () => void;
  onUseText: () => void;
}) {
  const t = useTranslations("capture");

  return (
    <div
      className="border-l-2 border-accent bg-accent-soft px-3 py-2 text-sm text-ink"
      role="alert"
    >
      <p>{error.message}</p>
      {error.action === "settings" ? (
        <Link
          className="mt-1 inline-block underline underline-offset-4 hover:text-ink"
          href="/settings"
        >
          {t("noKeyAction")}
        </Link>
      ) : null}
      {error.action === "text" ? (
        <button
          className="mt-1 inline-block underline underline-offset-4 hover:text-ink"
          onClick={onUseText}
          type="button"
        >
          {t("useText")}
        </button>
      ) : null}
      {canRetry ? (
        <button
          className="mt-1 block underline underline-offset-4 hover:text-ink"
          onClick={onRetry}
          type="button"
        >
          {t("retry")}
        </button>
      ) : null}
    </div>
  );
}

function DuplicateNote({
  duplicate,
  onContinueAnyway,
}: {
  duplicate: TicketDuplicate;
  onContinueAnyway: () => void;
}) {
  const t = useTranslations("capture");

  return (
    <div className="border-l-2 border-line bg-raised px-3 py-3" role="status">
      <p className="font-display text-xl leading-tight tracking-[-0.02em] text-ink">
        {t("duplicateTitle")}
      </p>
      <p className="mt-2 text-sm leading-relaxed text-ink-muted">
        {t("duplicateBody")}
      </p>
      <p className="mt-2 break-words text-sm text-ink">{duplicate.title}</p>
      <div className="mt-4 flex flex-wrap gap-2">
        <Link
          className="inline-flex h-11 items-center justify-center rounded-control border border-line px-5 text-sm font-medium text-ink transition-colors hover:bg-raised focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-canvas"
          href={`/recipes/${duplicate.id}`}
        >
          {t("openExisting")}
        </Link>
        <Button onClick={onContinueAnyway} type="button">
          {t("continueAnyway")}
        </Button>
      </div>
    </div>
  );
}

export function SourceTicket({
  mode,
  url,
  text,
  error,
  duplicate,
  busy,
  hasKey,
  canRetry,
  onModeChange,
  onUrlChange,
  onTextChange,
  onSubmit,
  onRetry,
  onUseText,
  onContinueAnyway,
  importBusy,
  importError,
  importResult,
  onMarkdownFiles,
  pendingCount,
}: SourceTicketProps) {
  const t = useTranslations("capture");

  return (
    <section
      aria-labelledby="source-ticket-title"
      className="relative min-w-0 overflow-hidden rounded-card border border-line bg-surface"
    >
      <div className="flex items-center gap-3 border-b border-line px-5 py-4 sm:px-6">
        <span aria-hidden="true" className="h-8 w-0.5 shrink-0 bg-accent-ink" />
        <div className="min-w-0">
          <p
            className="font-mono text-[10px] uppercase tracking-[0.18em] text-ink-muted"
            id="source-ticket-title"
          >
            {t("ticketLabel")}
          </p>
          <p className="mt-0.5 text-xs text-ink-muted">{t("ticketSubtitle")}</p>
        </div>
      </div>

      <div className="p-5 sm:p-6">
        {!hasKey ? (
          <div className="space-y-6">
            <NoKeyNote />
            <MarkdownImport
              busy={importBusy}
              error={importError}
              onFiles={onMarkdownFiles}
              pendingCount={pendingCount}
              result={importResult}
            />
          </div>
        ) : (
          <form className="space-y-6" noValidate onSubmit={onSubmit}>
            <div>
              <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-ink-muted">
                {t("originLabel")}
              </p>
              <div
                aria-label={t("originLabel")}
                className="mt-2 flex gap-6 border-b border-line"
                role="group"
              >
                {(["url", "text"] as const).map((value) => {
                  const active = mode === value;

                  return (
                    <button
                      aria-pressed={active}
                      className={cn(
                        "-mb-px rounded-sm border-b-2 pb-2 text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-surface",
                        active
                          ? "border-accent-ink text-ink"
                          : "border-transparent text-ink-muted hover:text-ink",
                      )}
                      key={value}
                      onClick={() => onModeChange(value)}
                      type="button"
                    >
                      {value === "url" ? t("tabVideo") : t("tabText")}
                    </button>
                  );
                })}
              </div>
            </div>

            {mode === "url" ? (
              <div>
                <label
                  className="block font-mono text-[11px] uppercase tracking-[0.14em] text-ink-muted"
                  htmlFor="source-url"
                >
                  {t("urlLabel")}
                </label>
                <input
                  autoComplete="off"
                  className="mt-2 h-12 w-full rounded-control border border-line bg-canvas px-3 text-sm text-ink placeholder:text-ink-muted/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-surface"
                  id="source-url"
                  onChange={(event) => onUrlChange(event.target.value)}
                  placeholder={t("urlPlaceholder")}
                  type="url"
                  value={url}
                />
                <p className="mt-2 text-xs leading-relaxed text-ink-muted">
                  {t("audioPrivacy")}
                </p>
              </div>
            ) : (
              <div>
                <label
                  className="block font-mono text-[11px] uppercase tracking-[0.14em] text-ink-muted"
                  htmlFor="source-text"
                >
                  {t("textLabel")}
                </label>
                <textarea
                  className="mt-2 min-h-56 w-full rounded-control border border-line bg-canvas px-3 py-3 text-sm leading-relaxed text-ink placeholder:text-ink-muted/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-surface"
                  id="source-text"
                  onChange={(event) => onTextChange(event.target.value)}
                  placeholder={t("textPlaceholder")}
                  value={text}
                />
                <p className="mt-2 text-xs leading-relaxed text-ink-muted">
                  {t("textPrivacy")}
                </p>
              </div>
            )}

            {mode === "text" ? (
              <MarkdownImport
                busy={importBusy}
                error={importError}
                onFiles={onMarkdownFiles}
                pendingCount={pendingCount}
                result={importResult}
              />
            ) : null}

            {error ? (
              <ErrorNote
                canRetry={canRetry}
                error={error}
                onRetry={onRetry}
                onUseText={onUseText}
              />
            ) : null}

            {duplicate ? (
              <DuplicateNote
                duplicate={duplicate}
                onContinueAnyway={onContinueAnyway}
              />
            ) : null}

            <div className="flex flex-wrap items-center gap-3 border-t border-line pt-5">
              <Button disabled={busy !== "idle"} type="submit">
                {busy === "checking" ? t("checking") : t("submit")}
              </Button>
              <p className="text-xs leading-relaxed text-ink-muted">
                {t("keyPrivacy")}
              </p>
            </div>
          </form>
        )}
      </div>
    </section>
  );
}
