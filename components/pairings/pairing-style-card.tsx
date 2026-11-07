"use client";

import { useTranslations } from "next-intl";
import { BottleCard } from "@/components/pairings/bottle-card";
import { PairingReason } from "@/components/pairings/pairing-reason";
import { Badge } from "@/components/ui/badge";
import { bottleMatchesStore } from "@/lib/pairings/presentation";
import type {
  PriceBand,
  RecommendedStyle,
} from "@/lib/pairings/schema";
import type { StoreFilter } from "@/types/pairings-ui";
import { cn } from "@/lib/cn";

export function PairingStyleCard({
  style,
  band,
  store,
  isAlcoholFree,
  featured,
}: {
  style: RecommendedStyle;
  band: PriceBand | null;
  store: StoreFilter;
  isAlcoholFree: boolean;
  featured: boolean;
}) {
  const t = useTranslations("pairings");
  const extras: string[] = [];

  if (style.traits.bubbles >= 3) extras.push(t("character.bubbles"));
  if (style.traits.tannin >= 3) extras.push(t("character.tannin"));
  if (style.traits.sweetness >= 3) extras.push(t("character.sweet"));

  let body = t("character.medium");

  if (style.traits.body >= 4) {
    body = t("character.full");
  } else if (style.traits.body <= 2) {
    body = t("character.light");
  }

  let acidity = t("character.mediumAcidity");

  if (style.traits.acidity >= 4) {
    acidity = t("character.highAcidity");
  } else if (style.traits.acidity <= 2) {
    acidity = t("character.lowAcidity");
  }

  const character = t("character.sentence", {
    noun: t(`character.noun.${style.kind}`),
    body,
    acidity,
    extras: extras.length > 0 ? `, ${extras.join(", ")}` : "",
  });

  const filteredBottles = style.bottles.filter(
    (bottle) =>
      bottleMatchesStore(bottle, store) &&
      (band === null || bottle.priceBand === band),
  );
  const bottles =
    band === null && filteredBottles.length > 2
      ? [filteredBottles[0], filteredBottles[filteredBottles.length - 1]]
      : filteredBottles.slice(0, 2);

  return (
    <article
      className={cn(
        "@container min-w-0 border bg-surface p-4",
        featured ? "border-accent-ink lg:col-span-2" : "border-line",
      )}
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <h4 className="break-words font-display text-2xl leading-tight text-ink">
            {style.name}
          </h4>
          {style.grapes.length > 0 || style.regions.length > 0 ? (
            <p className="mt-1 break-words text-xs uppercase tracking-[0.08em] text-ink-muted">
              {[...style.grapes, ...style.regions].join(" · ")}
            </p>
          ) : null}
        </div>
        <div className="flex shrink-0 flex-wrap gap-1.5">
          {isAlcoholFree ? (
            <Badge tone="green">{t("alcoholFreeLabel")}</Badge>
          ) : null}
          <Badge tone="neutral">
            {t("fit", { score: Math.round(style.score * 100) })}
          </Badge>
        </div>
      </div>

      <p className="mt-3 max-w-prose text-sm leading-relaxed text-ink">
        {character}
      </p>
      <PairingReason reasons={style.reasons} />

      {bottles.length > 0 ? (
        <ul className="mt-4 grid gap-2 @md:grid-cols-2">
          {bottles.map((bottle) => (
            <BottleCard
              bottle={bottle}
              key={bottle.id}
              kind={style.kind}
              wineColor={style.wineColor}
            />
          ))}
        </ul>
      ) : (
        <p className="mt-3 text-xs text-ink-muted">
          {band === null ? t("noBottles") : t("noBandBottles")}
        </p>
      )}
    </article>
  );
}
