"use client";

import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";

export function ServiceHeader({
  title,
  current,
  total,
  onExit,
}: {
  title: string;
  current: number;
  total: number;
  onExit: () => void;
}) {
  const t = useTranslations("cook");

  return (
    <header className="border-b border-line">
      <div className="mx-auto flex w-full max-w-5xl items-center justify-between gap-4 px-6 py-4">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-ink-muted">
            {t("eyebrow")}
          </p>
          <h1 className="mt-1 font-display text-2xl leading-tight tracking-[-0.02em] text-ink">
            {title}
          </h1>
        </div>

        <div className="flex items-center gap-3">
          <span className="font-mono text-xs text-ink-muted">
            {t("progress", { current, total })}
          </span>
          <Button onClick={onExit} size="sm" type="button" variant="ghost">
            {t("exit")}
          </Button>
        </div>
      </div>
    </header>
  );
}
