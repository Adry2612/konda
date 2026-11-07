"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { PairingReason } from "@/components/pairings/pairing-reason";
import { Badge } from "@/components/ui/badge";
import type { RecommendedRecipe } from "@/lib/pairings/schema";

export function PairingRecipeCard({
  item,
  label,
}: {
  item: RecommendedRecipe;
  label: string;
}) {
  const t = useTranslations("pairings");

  return (
    <li className="min-w-0 border border-line bg-surface p-4">
      <div className="flex min-w-0 flex-wrap items-start justify-between gap-2">
        <h4 className="min-w-0 break-words font-display text-xl leading-tight text-ink">
          {item.title}
        </h4>
        <Badge tone="neutral">{label}</Badge>
      </div>
      <PairingReason reasons={item.reasons} />
      <Link
        className="mt-3 inline-block text-sm underline underline-offset-4 hover:text-ink"
        href={`/recipes/${item.recipeId}`}
      >
        {t("openRecipe")}
      </Link>
    </li>
  );
}
