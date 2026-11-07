"use client";

import { useTranslations } from "next-intl";

export function CaptureIntro() {
  const t = useTranslations("capture");

  return (
    <header>
      <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-ink-muted">
        {t("commandEyebrow")}
      </p>
      <h1 className="mt-3 font-display text-5xl leading-[1.05] tracking-[-0.03em] text-ink">
        {t("title")}
      </h1>
      <p className="mt-4 max-w-xl text-sm leading-relaxed text-ink-muted">
        {t("subtitle")}
      </p>
      <dl className="mt-8 border-t border-line pt-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <dt className="font-mono text-[10px] uppercase tracking-[0.16em] text-ink-muted">
            {t("serviceNoteLabel")}
          </dt>
          <dd className="font-mono text-xs text-ink">
            {t("serviceNoteValue")}
          </dd>
        </div>
      </dl>
    </header>
  );
}
