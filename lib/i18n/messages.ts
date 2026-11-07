import en from "@/messages/en.json";
import es from "@/messages/es.json";
import type { Locale } from "@/lib/i18n/config";

export const catalogs = { es, en } as const;

export function getCatalog(locale: Locale) {
  return catalogs[locale];
}

function findSpanishValue(path: string): string | undefined {
  const value = path.split(".").reduce<unknown>((node, part) => {
    if (node && typeof node === "object" && part in node) {
      return (node as Record<string, unknown>)[part];
    }
    return undefined;
  }, es);

  return typeof value === "string" ? value : undefined;
}

/**
 * next-intl solo llama a este respaldo cuando la clave falta en el idioma
 * activo. Se devuelve el texto español para no exponer la clave técnica.
 */
export function getFallbackMessage({
  namespace,
  key,
}: {
  namespace?: string;
  key: string;
}): string {
  const path = namespace ? `${namespace}.${key}` : key;

  return findSpanishValue(path) ?? path;
}
