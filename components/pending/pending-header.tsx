"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";

export function PendingHeader({ title }: { title: string }) {
  const t = useTranslations("pending");

  return (
    <>
      <Link
        className="text-sm underline underline-offset-4 hover:text-ink"
        href="/recipes/pending"
      >
        {t("back")}
      </Link>

      <header className="mt-6">
        <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-ink-muted">
          {t("reviewEyebrow")}
        </p>
        <h1 className="mt-3 font-display text-5xl leading-[1.05] tracking-[-0.03em] text-ink">
          {title}
        </h1>
        <p className="mt-4 max-w-xl text-sm leading-relaxed text-ink-muted">
          {t("reviewSubtitle")}
        </p>
      </header>
    </>
  );
}
