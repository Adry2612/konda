"use client";

import { useTranslations } from "next-intl";
import Link from "next/link";
import type { ImportMarkdownResult } from "@/app/(app)/recipes/new/import-actions";

export type MarkdownImportProps = {
  busy: boolean;
  error: string | null;
  onFiles: (files: File[]) => void;
  pendingCount: number;
  result: ImportMarkdownResult | null;
};

export function MarkdownImport({
  busy,
  error,
  onFiles,
  pendingCount,
  result,
}: MarkdownImportProps) {
  const t = useTranslations("capture");

  return (
    <div className="rounded-control border border-dashed border-line bg-raised/40 px-4 py-4">
      <div className="flex flex-wrap items-center gap-3">
        <label
          className="inline-flex h-10 cursor-pointer items-center justify-center rounded-control border border-line bg-surface px-4 text-sm font-medium text-ink transition-colors hover:bg-raised focus-within:ring-2 focus-within:ring-accent focus-within:ring-offset-2 focus-within:ring-offset-canvas aria-disabled:pointer-events-none aria-disabled:opacity-40"
          aria-disabled={busy}
        >
          <input
            accept=".md,.markdown,text/markdown"
            className="sr-only"
            disabled={busy}
            multiple
            onChange={(event) => {
              const files = Array.from(event.target.files ?? []);
              event.target.value = "";

              if (files.length > 0) {
                onFiles(files);
              }
            }}
            type="file"
          />
          {busy ? t("markdown.importing") : t("markdown.label")}
        </label>

        <Link
          className="text-sm underline underline-offset-4 hover:text-ink"
          href="/recipes/pending"
        >
          {pendingCount > 0
            ? t("markdown.pendingLink", { count: pendingCount })
            : t("markdown.pendingEmpty")}
        </Link>
      </div>

      <p className="mt-2 text-xs leading-relaxed text-ink-muted">
        {t("markdown.hint")}
      </p>

      {result ? (
        <div className="mt-3 space-y-1 text-sm text-ink" role="status">
          <p>
            {result.ok
              ? t("markdown.result", {
                  imported: result.imported,
                  skipped: result.skipped,
                })
              : t(`markdown.errors.${result.error}`)}
          </p>
          {result.ok && result.skipped > 0 ? (
            <p className="text-xs text-ink-muted">
              {t("markdown.duplicateHint")}
            </p>
          ) : null}
          {result.ok && result.coversRecovered > 0 ? (
            <p className="text-xs text-ink-muted">
              {t("markdown.coversRecovered", {
                count: result.coversRecovered,
              })}
            </p>
          ) : null}
          {result.ok && result.imagesSkipped > 0 ? (
            <p className="text-xs text-ink-muted">
              {t("markdown.imagesSkipped", { count: result.imagesSkipped })}
            </p>
          ) : null}
          {result.ok && result.truncated ? (
            <p className="text-xs text-ink-muted">{t("markdown.truncated")}</p>
          ) : null}
        </div>
      ) : null}

      {error ? (
        <p className="mt-3 text-sm text-ink" role="alert">
          {t(`markdown.errors.${error}`)}
        </p>
      ) : null}
    </div>
  );
}
