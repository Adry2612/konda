"use client";

import { useTranslations } from "next-intl";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export function ServiceTimer({
  remaining,
  running,
  notStarted,
  finished,
  onStart,
  onPause,
  onReset,
}: {
  remaining: string;
  running: boolean;
  notStarted: boolean;
  finished: boolean;
  onStart: () => void;
  onPause: () => void;
  onReset: () => void;
}) {
  const t = useTranslations("cook");

  return (
    <div className="mt-8 rounded-card border border-line bg-surface p-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-ink-muted">
            {t("timerLabel")}
          </p>
          <p
            aria-live="polite"
            className="mt-1 font-mono text-5xl tabular-nums text-ink"
          >
            {remaining}
          </p>
        </div>

        {finished ? <Badge tone="amber">{t("timerDone")}</Badge> : null}
      </div>

      <div className="mt-5 flex flex-wrap gap-2">
        {!running ? (
          <Button onClick={onStart} size="sm" type="button">
            {notStarted ? t("timerStart") : t("timerResume")}
          </Button>
        ) : (
          <Button
            onClick={onPause}
            size="sm"
            type="button"
            variant="secondary"
          >
            {t("timerPause")}
          </Button>
        )}
        <Button
          onClick={onReset}
          size="sm"
          type="button"
          variant="ghost"
        >
          {t("timerReset")}
        </Button>
      </div>
    </div>
  );
}
