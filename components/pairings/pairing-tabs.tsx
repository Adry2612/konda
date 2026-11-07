"use client";

import { useTranslations } from "next-intl";
import type { PairingTab } from "@/types/pairings-ui";
import { cn } from "@/lib/cn";

export function PairingTabs({
  tab,
  onChange,
}: {
  tab: PairingTab;
  onChange: (tab: PairingTab) => void;
}) {
  const t = useTranslations("pairings");

  return (
    <div className="mt-4 flex flex-wrap gap-2" role="group">
      {(
        [
          ["drinks", "tabs.drinks"],
          ["sides", "tabs.sides"],
          ["desserts", "tabs.desserts"],
        ] as const
      ).map(([value, key]) => (
        <button
          aria-pressed={tab === value}
          className={cn(
            "h-9 rounded-control border px-3 text-sm",
            tab === value
              ? "border-ink bg-ink text-canvas"
              : "border-line text-ink-muted hover:text-ink",
          )}
          key={value}
          onClick={() => onChange(value)}
          type="button"
        >
          {t(key)}
        </button>
      ))}
    </div>
  );
}
