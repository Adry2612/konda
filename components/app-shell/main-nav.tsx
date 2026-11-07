"use client";

import { useTranslations } from "next-intl";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BookOpen,
  Bookmarks,
  GearSix,
  Jar,
  Notebook,
} from "@phosphor-icons/react";
import { cn } from "@/lib/cn";

const items = [
  { href: "/", labelKey: "library", icon: BookOpen, match: ["/", "/recipes"] },
  {
    href: "/recetario",
    labelKey: "recipeBook",
    icon: Bookmarks,
    match: ["/recetario"],
  },
  { href: "/pantry", labelKey: "pantry", icon: Jar, match: ["/pantry"] },
  {
    href: "/glossary",
    labelKey: "glossary",
    icon: Notebook,
    match: ["/glossary"],
  },
  { href: "/settings", labelKey: "settings", icon: GearSix, match: ["/settings"] },
] as const;

function isActivePath(pathname: string, matches: readonly string[]): boolean {
  return matches.some(
    (match) => pathname === match || pathname.startsWith(`${match}/`),
  );
}

export function MainNav() {
  const t = useTranslations("nav");
  const pathname = usePathname();

  return (
    <>
      {items.map((item) => {
        const active = isActivePath(pathname, item.match);
        const Icon = item.icon;

        return (
          <Link
            key={item.href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "inline-flex items-center gap-2 rounded-control px-1 py-2 text-xs transition-colors sm:px-2.5",
              active
                ? "bg-raised text-ink"
                : "text-ink-muted hover:bg-raised hover:text-ink",
            )}
            href={item.href}
          >
            <Icon aria-hidden="true" size={18} weight={active ? "fill" : "bold"} />
            <span className="hidden sm:inline">{t(item.labelKey)}</span>
            <span className="sr-only sm:hidden">{t(item.labelKey)}</span>
          </Link>
        );
      })}
    </>
  );
}
