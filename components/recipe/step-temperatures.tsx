"use client";

import { useLocale, useTranslations } from "next-intl";
import { Badge } from "@/components/ui/badge";
import type { RecipeTemperature } from "@/lib/schemas/recipe";

/** Grados Celsius siempre; Fahrenheit añadido solo en inglés. */
export function formatTemperature(celsius: number, locale: string): string {
  const value = `${Math.round(celsius)} °C`;

  return locale.toLowerCase().startsWith("es")
    ? value
    : `${value} / ${Math.round((celsius * 9) / 5 + 32)} °F`;
}

export function StepTemperatures({
  temperatures,
}: {
  temperatures?: RecipeTemperature[];
}) {
  const t = useTranslations("recipe");
  const locale = useLocale();

  if (!temperatures || temperatures.length === 0) {
    return null;
  }

  return (
    <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-[11px] text-ink-muted">
      {temperatures.map((temperature, index) => (
        <span
          className="inline-flex items-center gap-1.5"
          key={`${temperature.context}-${index}`}
        >
          <span>
            {formatTemperature(temperature.celsius, locale)} ·{" "}
            {t(`temperature.context.${temperature.context}`)}
          </span>
          {temperature.source === "suggested" ? (
            <Badge tone="amber">{t("temperature.suggested")}</Badge>
          ) : null}
        </span>
      ))}
    </div>
  );
}
