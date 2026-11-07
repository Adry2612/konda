"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import type { RecipeGroup } from "@/lib/recipes/group";

export function CategoryIndex({ groups }: { groups: RecipeGroup[] }) {
  const t = useTranslations("recipeBook");
  const tLibrary = useTranslations("library");

  if (groups.length === 0) {
    return null;
  }

  return (
    <nav aria-label={t("indexLabel")} className="mt-8">
      <ul className="flex flex-wrap gap-2">
        {groups.map((group) => (
          <li key={group.category}>
            <Link
              className="inline-flex items-center gap-2 rounded-full border border-line px-3 py-1.5 text-xs text-ink transition-colors hover:bg-raised"
              href={`#category-${group.category}`}
            >
              <span>{tLibrary(`category.${group.category}`)}</span>
              <span className="font-mono text-[10px] text-ink-muted">
                {group.recipes.length}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
