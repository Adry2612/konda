"use client";

import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { discardPendingRecipe } from "@/app/(app)/recipes/pending/actions";

export function DiscardPendingButton({ id }: { id: string }) {
  const t = useTranslations("pending");
  const router = useRouter();
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState(false);
  const [pending, startTransition] = useTransition();

  function discard() {
    setError(false);
    startTransition(async () => {
      const result = await discardPendingRecipe(id);

      if (!result.ok) {
        setError(true);
        return;
      }

      setConfirming(false);
      router.refresh();
    });
  }

  if (!confirming) {
    return (
      <Button
        disabled={pending}
        onClick={() => setConfirming(true)}
        size="sm"
        type="button"
        variant="danger"
      >
        {t("discard")}
      </Button>
    );
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <p className="text-sm text-ink">{t("discardConfirm")}</p>
      <Button
        disabled={pending}
        onClick={discard}
        size="sm"
        type="button"
        variant="danger"
      >
        {t("discard")}
      </Button>
      <Button
        disabled={pending}
        onClick={() => setConfirming(false)}
        size="sm"
        type="button"
        variant="ghost"
      >
        {t("discardCancel")}
      </Button>
      {error ? (
        <p className="text-xs text-ink" role="alert">
          {t("discardFailed")}
        </p>
      ) : null}
    </div>
  );
}
