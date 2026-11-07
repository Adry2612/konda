"use client";

import { useTranslations } from "next-intl";
import { PairingStyleCard } from "@/components/pairings/pairing-style-card";
import { Select } from "@/components/ui/select";
import type {
  PriceBand,
  RecommendedStyle,
  Retailer,
} from "@/lib/pairings/schema";
import type { StoreFilter } from "@/types/pairings-ui";
import { cn } from "@/lib/cn";

export function PairingDrinksPanel({
  mainStyles,
  extraAlcoholFree,
  retailers,
  hasAlcohol,
  availableBands,
  effectiveBand,
  store,
  hideAlcohol,
  onStoreChange,
  onToggleHideAlcohol,
  onSelectBand,
}: {
  mainStyles: RecommendedStyle[];
  extraAlcoholFree: RecommendedStyle[];
  retailers: Set<Retailer>;
  hasAlcohol: boolean;
  availableBands: PriceBand[];
  effectiveBand: PriceBand | null;
  store: StoreFilter;
  hideAlcohol: boolean;
  onStoreChange: (store: StoreFilter) => void;
  onToggleHideAlcohol: () => void;
  onSelectBand: (band: PriceBand | null) => void;
}) {
  const t = useTranslations("pairings");

  return (
    <div className="mt-4">
      <div className="flex flex-wrap items-center gap-3">
        <button
          aria-pressed={hideAlcohol}
          className={cn(
            "h-9 rounded-control border px-3 text-sm",
            hideAlcohol
              ? "border-ink bg-ink text-canvas"
              : "border-line text-ink-muted hover:text-ink",
          )}
          onClick={onToggleHideAlcohol}
          type="button"
        >
          {t("hideAlcohol")}
        </button>

        {retailers.size > 0 ? (
          <label className="flex max-w-full flex-wrap items-center gap-2 text-sm text-ink-muted">
            {t("storeLabel")}
            <Select
              className="h-9 max-w-full"
              onChange={(event) => {
                onStoreChange(event.target.value as StoreFilter);
              }}
              value={store}
            >
              <option value="any">{t("retailers.any")}</option>
              {[...retailers].map((retailer) => (
                <option key={retailer} value={retailer}>
                  {t(`retailers.${retailer}`)}
                </option>
              ))}
            </Select>
          </label>
        ) : null}
      </div>

      {availableBands.length > 0 ? (
        <div className="mt-4">
          <h3 className="font-mono text-[11px] uppercase tracking-[0.18em] text-ink-muted">
            {t("budget")}
          </h3>
          <div
            aria-label={t("budget")}
            className="mt-2 flex flex-wrap gap-2"
            role="group"
          >
            <button
              aria-pressed={effectiveBand === null}
              className={cn(
                "h-8 rounded-full border px-3 text-xs",
                effectiveBand === null
                  ? "border-ink bg-ink text-canvas"
                  : "border-line text-ink-muted hover:text-ink",
              )}
              onClick={() => onSelectBand(null)}
              type="button"
            >
              {t("allBands")}
            </button>
            {availableBands.map((band) => (
              <button
                aria-pressed={effectiveBand === band}
                className={cn(
                  "h-8 rounded-full border px-3 text-xs",
                  effectiveBand === band
                    ? "border-ink bg-ink text-canvas"
                    : "border-line text-ink-muted hover:text-ink",
                )}
                key={band}
                onClick={() => onSelectBand(band)}
                type="button"
              >
                {t(`bands.${band}`)}
              </button>
            ))}
          </div>
        </div>
      ) : (
        <p className="mt-4 text-xs text-ink-muted">
          {t("noBottlesForFilter")}
        </p>
      )}

      <div className="mt-5 grid gap-3 lg:grid-cols-2">
        {mainStyles.map((style, index) => (
          <PairingStyleCard
            band={effectiveBand}
            featured={index === 0}
            isAlcoholFree={!style.alcohol}
            key={style.styleId}
            store={store}
            style={style}
          />
        ))}
      </div>

      {extraAlcoholFree.length > 0 ? (
        <div className="mt-6">
          <h3 className="font-mono text-[11px] uppercase tracking-[0.18em] text-ink-muted">
            {t("alcoholFreeSection")}
          </h3>
          <p className="mt-1 text-xs text-ink-muted">
            {t("alcoholFreeSectionHint")}
          </p>
          <div className="mt-2 grid gap-3 lg:grid-cols-2">
            {extraAlcoholFree.map((style) => (
              <PairingStyleCard
                band={effectiveBand}
                featured={false}
                isAlcoholFree
                key={style.styleId}
                store={store}
                style={style}
              />
            ))}
          </div>
        </div>
      ) : null}

      {hasAlcohol ? (
        <p className="mt-4 text-xs leading-relaxed text-ink-muted">
          {t("responsible")}
        </p>
      ) : null}

      <p className="mt-2 text-xs leading-relaxed text-ink-muted">
        {t("priceNote")}
      </p>
    </div>
  );
}
