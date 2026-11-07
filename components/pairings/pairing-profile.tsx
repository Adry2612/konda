"use client";

import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { Badge } from "@/components/ui/badge";
import { formatDate, profileChips } from "@/lib/pairings/presentation";
import type { PersistedPairing } from "@/lib/pairings/schema";

export function PairingProfile({
  pairing,
  recommendation,
  hasKey,
}: {
  pairing: PersistedPairing | null;
  recommendation: PersistedPairing["recommendations"];
  hasKey: boolean;
}) {
  const t = useTranslations("pairings");
  const locale = useLocale();

  return (
    <>
      <div className="mt-4 flex flex-wrap items-center gap-2">
        {profileChips(recommendation.profile).map((chip) => (
          <Badge key={chip} tone="neutral">
            {t(chip)}
          </Badge>
        ))}
      </div>

      <p className="mt-2 text-xs text-ink-muted">
        {t("generatedAt", {
          date: formatDate(pairing?.generatedAt ?? "", locale),
        })}
      </p>

      {!hasKey ? (
        <p className="mt-2 text-xs text-ink-muted">
          {t("noKey")}{" "}
          <Link
            className="underline underline-offset-4 hover:text-ink"
            href="/settings"
          >
            {t("noKeyCta")}
          </Link>
        </p>
      ) : null}

      {recommendation.moderateFit ? (
        <p className="mt-3 border-l-2 border-accent-ink bg-surface px-3 py-2 text-sm text-ink">
          {t("moderateFit")}
        </p>
      ) : null}
    </>
  );
}
