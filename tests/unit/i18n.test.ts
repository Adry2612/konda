import { describe, expect, it } from "vitest";
import en from "@/messages/en.json";
import es from "@/messages/es.json";
import { isLocale, resolveLocale } from "@/lib/i18n/config";
import { catalogs, getFallbackMessage } from "@/lib/i18n/messages";

function leafPaths(value: unknown, prefix = ""): string[] {
  if (typeof value !== "object" || value === null) {
    return [prefix];
  }

  return Object.entries(value).flatMap(([key, child]) =>
    leafPaths(child, prefix ? `${prefix}.${key}` : key),
  );
}

describe("selección de idioma", () => {
  it("usa español cuando no hay cookie", () => {
    expect(resolveLocale(undefined)).toBe("es");
  });

  it("ignora una cookie con un idioma no soportado", () => {
    expect(resolveLocale("fr")).toBe("es");
  });

  it("respeta el idioma de la cookie cuando es válido", () => {
    expect(resolveLocale("en")).toBe("en");
  });

  it("reconoce solo los idiomas declarados", () => {
    expect(isLocale("es")).toBe(true);
    expect(isLocale("en")).toBe(true);
    expect(isLocale("de")).toBe(false);
    expect(isLocale(undefined)).toBe(false);
  });

  it("entrega el catálogo del idioma resuelto", () => {
    expect(catalogs[resolveLocale("en")]).toBe(en);
    expect(catalogs[resolveLocale("fr")]).toBe(es);
  });
});

describe("respaldo de traducciones", () => {
  it("devuelve el texto español cuando la clave falta en el idioma activo", () => {
    expect(getFallbackMessage({ namespace: "auth", key: "title" })).toBe(
      es.auth.title,
    );
    expect(getFallbackMessage({ namespace: "auth", key: "title" })).not.toBe(
      en.auth.title,
    );
  });

  it("mantiene la ruta técnica solo si la clave no existe en ningún catálogo", () => {
    expect(getFallbackMessage({ namespace: "auth", key: "inexistente" })).toBe(
      "auth.inexistente",
    );
  });
});

describe("paridad de catálogos", () => {
  it("español e inglés declaran exactamente las mismas claves", () => {
    const spanishKeys = leafPaths(es).sort();
    const englishKeys = leafPaths(en).sort();

    expect(englishKeys).toEqual(spanishKeys);
  });
});
