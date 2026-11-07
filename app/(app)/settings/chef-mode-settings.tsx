"use client";

import { useSyncExternalStore } from "react";
import { useTranslations } from "next-intl";
import { Badge } from "@/components/ui/badge";
import { CHEF_MODES } from "@/lib/chef-modes/catalog";
import {
  getChefModeSnapshot,
  setChefModeEnabled,
  subscribeChefMode,
} from "@/lib/chef-modes/preference";
import { cn } from "@/lib/cn";

/** Preferencia de narración: hoy solo el modo The Bear. */
export function ChefModeSettings() {
  const t = useTranslations("chefModes");
  const mode = useSyncExternalStore(
    subscribeChefMode,
    getChefModeSnapshot,
    () => null,
  );
  const bear = CHEF_MODES.bear;
  const active = mode === "bear";

  return (
    <div>
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl tracking-[-0.02em] text-ink">
            {t("settingsTitle")}
          </h2>
          <p className="mt-3 max-w-lg text-sm leading-relaxed text-ink-muted">
            {t("settingsDescription")}
          </p>
        </div>
        <Badge tone={active ? "green" : "neutral"}>
          {active ? t("on") : t("off")}
        </Badge>
      </div>

      <div className="mt-6 flex items-start justify-between gap-4 rounded-card border border-line p-4">
        <div className="min-w-0">
          <p className="text-sm font-medium text-ink">{t(bear.nameKey)}</p>
          <p className="mt-1 text-sm leading-relaxed text-ink-muted">
            {t(bear.descriptionKey)}
          </p>
        </div>

        <button
          aria-checked={active}
          aria-label={t("toggleLabel")}
          className="relative h-11 w-14 shrink-0"
          onClick={() => setChefModeEnabled(!active)}
          role="switch"
          type="button"
        >
          <span
            aria-hidden="true"
            className={cn(
              "absolute inset-x-0 top-1/2 h-8 -translate-y-1/2 rounded-full border transition-colors",
              active ? "border-ink bg-ink" : "border-line bg-raised",
            )}
          />
          <span
            aria-hidden="true"
            className={cn(
              "absolute top-1/2 size-6 -translate-y-1/2 rounded-full bg-canvas transition-transform",
              active ? "translate-x-7" : "translate-x-1",
            )}
          />
        </button>
      </div>
    </div>
  );
}
