"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { CaptureHeader } from "@/components/capture/capture-header";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

export function CaptureDone({
  saved,
  discarded,
  onReset,
}: {
  saved: number;
  discarded: number;
  onReset: () => void;
}) {
  const t = useTranslations("capture");

  return (
    <div className="mx-auto w-full max-w-5xl">
      <CaptureHeader
        eyebrow={t("reviewTitle")}
        subtitle={t("doneSubtitle")}
        title={t("doneTitle")}
      />
      <Card className="mt-8 max-w-2xl">
        <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-ink-muted">
          {t("doneSummary", { saved, discarded })}
        </p>
        <div className="mt-6 flex flex-wrap gap-2">
          <Link
            className="inline-flex h-11 items-center justify-center rounded-control bg-ink px-5 text-sm font-medium text-canvas"
            href="/"
          >
            {t("doneLibrary")}
          </Link>
          <Button onClick={onReset} type="button" variant="ghost">
            {t("doneAgain")}
          </Button>
        </div>
      </Card>
    </div>
  );
}
