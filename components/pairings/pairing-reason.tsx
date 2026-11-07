"use client";

import { useTranslations } from "next-intl";
import type { PairingReason as PairingReasonType } from "@/lib/pairings/schema";

export function PairingReason({ reasons }: { reasons: PairingReasonType[] }) {
  const t = useTranslations("pairings");
  const positive = reasons.filter((reason) => reason.direction === "positive");
  const visible = (positive.length > 0 ? positive : reasons).slice(0, 4);
  const text = visible
    .map((reason) =>
      t.has(`reasons.${reason.rule}`)
        ? t(`reasons.${reason.rule}`)
        : reason.rule,
    )
    .join(" ");

  return (
    <p className="mt-3 max-w-prose break-words text-sm leading-relaxed text-ink-muted">
      {text}
    </p>
  );
}
