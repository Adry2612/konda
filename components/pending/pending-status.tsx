"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";

export function PendingStatus({
  hasKey,
  errorMessage,
  onExtract,
}: {
  hasKey: boolean;
  errorMessage: string | null;
  onExtract: () => void;
}) {
  const t = useTranslations("pending");

  if (!hasKey) {
    return (
      <section
        className="mt-8 rounded-card border border-line bg-surface p-6"
        role="status"
      >
        <h2 className="font-display text-2xl tracking-[-0.02em] text-ink">
          {t("noKeyTitle")}
        </h2>
        <p className="mt-3 text-sm leading-relaxed text-ink-muted">
          {t("noKeyBody")}
        </p>
        <Link
          className="mt-5 inline-flex h-11 items-center rounded-control bg-ink px-5 text-sm font-medium text-canvas"
          href="/settings"
        >
          {t("noKeyAction")}
        </Link>
      </section>
    );
  }

  return (
    <section className="mt-8 rounded-card border border-line bg-surface p-6">
      <Button onClick={onExtract} type="button">
        {t("extract")}
      </Button>

      {errorMessage ? (
        <div className="mt-4" role="alert">
          <p className="text-sm text-ink">{errorMessage}</p>
          <Button
            className="mt-3"
            onClick={onExtract}
            size="sm"
            type="button"
            variant="secondary"
          >
            {t("retry")}
          </Button>
        </div>
      ) : null}
    </section>
  );
}
