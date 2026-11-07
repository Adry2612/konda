"use client";

import { useLocale, useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { startTransition, useState } from "react";
import { cn } from "@/lib/cn";
import { setLocaleCookie } from "@/lib/i18n/client";
import { locales, type Locale } from "@/lib/i18n/config";
import { createClient } from "@/lib/supabase/client";

export function LocaleSwitcher() {
  const activeLocale = useLocale() as Locale;
  const t = useTranslations("language");
  const router = useRouter();
  const [pending, setPending] = useState<Locale | null>(null);

  async function choose(locale: Locale) {
    if (locale === activeLocale || pending) {
      return;
    }

    setPending(locale);
    setLocaleCookie(locale);

    try {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (user) {
        await supabase.from("profiles").update({ locale }).eq("id", user.id);
      }
    } catch {
      // La cookie ya conserva la preferencia en este navegador.
    }

    startTransition(() => {
      router.refresh();
      setPending(null);
    });
  }

  return (
    <div
      aria-label={t("label")}
      className="flex items-center gap-1 rounded-control border border-line p-0.5"
      role="group"
    >
      {locales.map((locale) => {
        const isActive = locale === activeLocale;

        return (
          <button
            key={locale}
            aria-pressed={isActive}
            className={cn(
              "rounded-[4px] px-1.5 py-1 font-mono text-[10px] uppercase tracking-[0.08em] transition-colors sm:px-2",
              isActive
                ? "bg-raised text-ink"
                : "text-ink-muted hover:text-ink",
            )}
            disabled={pending !== null}
            onClick={() => choose(locale)}
            type="button"
          >
            {locale}
          </button>
        );
      })}
    </div>
  );
}
