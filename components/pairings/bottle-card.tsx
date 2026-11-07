"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Badge } from "@/components/ui/badge";
import { BottleIllustration } from "@/components/pairings/bottle-illustration";
import { cn } from "@/lib/cn";
import type {
  BottleSnapshot,
  StyleKind,
  WineColor,
} from "@/lib/pairings/schema";

export function BottleCard({
  bottle,
  kind,
  wineColor,
}: {
  bottle: BottleSnapshot;
  kind: StyleKind;
  wineColor: WineColor | null;
}) {
  const t = useTranslations("pairings");
  const [imageFailed, setImageFailed] = useState(false);
  const [imageLoaded, setImageLoaded] = useState(false);
  const showPhoto = Boolean(bottle.verifiedAt) && !imageFailed;

  return (
    <li className="min-w-0 border border-line bg-canvas p-3">
      <div className="flex items-center gap-3">
        <div className="relative flex h-28 w-20 shrink-0 items-center justify-center text-accent-ink">
          {!imageLoaded ? (
            <BottleIllustration
              className="absolute h-28 w-auto"
              kind={kind}
              wineColor={wineColor}
            />
          ) : null}
          {showPhoto ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              alt={bottle.name}
              className={cn(
                "relative h-28 max-w-full object-contain transition-opacity duration-200",
                imageLoaded ? "opacity-100" : "opacity-0",
              )}
              onError={() => setImageFailed(true)}
              onLoad={() => setImageLoaded(true)}
              src={`/api/pairings/bottle-image?ean=${bottle.ean}`}
            />
          ) : null}
        </div>

        <div className="min-w-0 flex-1">
          <p className="break-words text-sm font-medium leading-snug text-ink">
            {bottle.name}
          </p>
          <p className="mt-0.5 break-words text-xs text-ink-muted">
            {[bottle.winery, bottle.region].filter(Boolean).join(" · ")}
          </p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            <Badge tone="neutral">{t(`bands.${bottle.priceBand}`)}</Badge>
            {bottle.retailers.map((retailer) => (
              <Badge key={retailer.retailer} tone="green">
                {t(`retailers.${retailer.retailer}`)}
              </Badge>
            ))}
            {bottle.vintageSensitive ? (
              <Badge tone="amber">{t("vintageSensitive")}</Badge>
            ) : null}
          </div>
        </div>
      </div>

      {showPhoto ? (
        <a
          className="mt-2 inline-block text-[11px] text-ink-muted underline underline-offset-4 hover:text-ink"
          href={`https://world.openfoodfacts.org/product/${bottle.ean}`}
          rel="noreferrer"
          target="_blank"
        >
          {t("photoCredit")}
        </a>
      ) : null}
    </li>
  );
}
