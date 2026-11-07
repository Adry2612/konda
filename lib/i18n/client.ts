import { LOCALE_COOKIE, type Locale } from "@/lib/i18n/config";

const ONE_YEAR = 60 * 60 * 24 * 365;

export const LOCALE_COOKIE_MAX_AGE = ONE_YEAR;

export function setLocaleCookie(locale: Locale): void {
  const secure =
    typeof window !== "undefined" && window.location.protocol === "https:"
      ? "; secure"
      : "";

  document.cookie = `${LOCALE_COOKIE}=${locale}; path=/; max-age=${ONE_YEAR}; samesite=lax${secure}`;
}
