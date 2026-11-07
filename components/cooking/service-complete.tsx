"use client";

import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";

export function ServiceComplete({
  onBack,
  onRepeat,
}: {
  onBack: () => void;
  onRepeat: () => void;
}) {
  const t = useTranslations("cook");

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-3xl flex-col justify-center px-6 py-16">
      <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-accent-ink">
        {t("eyebrow")}
      </p>
      <h1 className="mt-4 font-display text-5xl leading-[1.05] tracking-[-0.03em] text-ink">
        {t("completedTitle")}
      </h1>
      <p className="mt-4 max-w-xl text-sm leading-relaxed text-ink-muted">
        {t("completedBody")}
      </p>
      <div className="mt-8 flex flex-wrap gap-2">
        <Button onClick={onBack} type="button">
          {t("backToRecipe")}
        </Button>
        <Button onClick={onRepeat} type="button" variant="secondary">
          {t("repeat")}
        </Button>
      </div>
    </div>
  );
}
