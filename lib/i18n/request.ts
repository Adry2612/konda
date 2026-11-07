import { cookies } from "next/headers";
import { getRequestConfig } from "next-intl/server";
import { LOCALE_COOKIE, resolveLocale } from "@/lib/i18n/config";
import { getCatalog, getFallbackMessage } from "@/lib/i18n/messages";

export default getRequestConfig(async () => {
  const store = await cookies();
  const locale = resolveLocale(store.get(LOCALE_COOKIE)?.value);

  return {
    locale,
    messages: getCatalog(locale),
    getMessageFallback: getFallbackMessage,
  };
});
