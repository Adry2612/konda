"use client";

import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";

export function ServiceExitDialog({
  open,
  onKeep,
  onDiscard,
  onCancel,
}: {
  open: boolean;
  onKeep: () => void;
  onDiscard: () => void;
  onCancel: () => void;
}) {
  const t = useTranslations("cook");

  if (!open) {
    return null;
  }

  return (
    <div
      aria-labelledby="exit-title"
      aria-modal="true"
      className="fixed inset-0 z-50 grid place-items-center bg-canvas/80 p-6 backdrop-blur-sm"
      role="dialog"
    >
      <div className="w-full max-w-md rounded-card border border-line bg-surface p-6">
        <h2
          className="font-display text-2xl tracking-[-0.02em] text-ink"
          id="exit-title"
        >
          {t("exitTitle")}
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-ink-muted">
          {t("exitBody")}
        </p>

        <div className="mt-5 flex flex-col gap-2">
          <Button onClick={onKeep} type="button">
            {t("keepAndExit")}
          </Button>
          <Button onClick={onDiscard} type="button" variant="danger">
            {t("discardExit")}
          </Button>
          <Button onClick={onCancel} type="button" variant="ghost">
            {t("keepCooking")}
          </Button>
        </div>
      </div>
    </div>
  );
}
