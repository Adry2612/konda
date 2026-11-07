"use client";

import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";

export function PendingDiscardConfirm({
  open,
  discarding,
  onConfirm,
  onCancel,
}: {
  open: boolean;
  discarding: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const t = useTranslations("pending");

  if (!open) {
    return null;
  }

  return (
    <div
      className="mb-6 flex flex-wrap items-center gap-3 rounded-control border border-accent/40 bg-accent-soft px-4 py-3 text-sm text-ink"
      role="alertdialog"
      aria-label={t("discardConfirm")}
    >
      <p>{t("discardConfirm")}</p>
      <Button
        disabled={discarding}
        onClick={onConfirm}
        size="sm"
        type="button"
        variant="danger"
      >
        {t("discard")}
      </Button>
      <Button
        disabled={discarding}
        onClick={onCancel}
        size="sm"
        type="button"
        variant="ghost"
      >
        {t("discardCancel")}
      </Button>
    </div>
  );
}
