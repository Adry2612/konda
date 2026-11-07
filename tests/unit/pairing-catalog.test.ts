import { describe, expect, it } from "vitest";
import {
  pairingCatalog,
  pairingAccompaniments,
  pairingBottles,
  pairingStyles,
} from "@/lib/pairings/catalog";
import {
  PRICE_BANDS,
  isValidEan,
  pairingCatalogSchema,
} from "@/lib/pairings/schema";

describe("catálogo de maridajes", () => {
  it("cumple el esquema completo", () => {
    const parsed = pairingCatalogSchema.safeParse(pairingCatalog);

    expect(parsed.success).toBe(true);
  });

  it("tiene identificadores únicos", () => {
    const styleIds = pairingStyles.map((style) => style.id);
    const bottleIds = pairingBottles.map((bottle) => bottle.id);
    const accompanimentIds = pairingAccompaniments.map((item) => item.id);

    expect(new Set(styleIds).size).toBe(styleIds.length);
    expect(new Set(bottleIds).size).toBe(bottleIds.length);
    expect(new Set(accompanimentIds).size).toBe(accompanimentIds.length);
  });

  it("cada botella apunta a un estilo existente y cada estilo tiene botellas", () => {
    const styleIds = new Set(pairingStyles.map((style) => style.id));

    for (const bottle of pairingBottles) {
      expect(styleIds.has(bottle.styleId)).toBe(true);
    }

    for (const style of pairingStyles) {
      expect(
        pairingBottles.some((bottle) => bottle.styleId === style.id),
      ).toBe(true);
    }
  });

  it("usa EAN válidos y códigos de barras únicos", () => {
    const eans = pairingBottles.map((bottle) => bottle.ean);

    expect(new Set(eans).size).toBe(eans.length);

    for (const ean of eans) {
      expect(isValidEan(ean)).toBe(true);
    }
  });

  it("reparte las botellas entre las seis bandas de precio", () => {
    const bands = new Set(pairingBottles.map((bottle) => bottle.priceBand));

    for (const band of PRICE_BANDS) {
      expect(bands.has(band)).toBe(true);
    }

    expect(pairingBottles.length).toBeGreaterThanOrEqual(60);
  });

  it("no declara una tienda sin verificación", () => {
    for (const bottle of pairingBottles) {
      if (bottle.retailers.length > 0) {
        expect(bottle.verifiedAt).not.toBeNull();
      }

      for (const retailer of bottle.retailers) {
        expect(retailer.verifiedAt).toMatch(/^\d{4}-\d{2}-\d{2}$/);
        expect(retailer.source.length).toBeGreaterThan(0);
      }
    }
  });

  it("incluye bebidas sin alcohol y acompañamientos suficientes", () => {
    const alcoholFreeStyles = pairingStyles.filter(
      (style) => style.kind === "alcohol_free",
    );

    expect(alcoholFreeStyles.length).toBeGreaterThanOrEqual(3);
    expect(pairingAccompaniments.length).toBeGreaterThanOrEqual(12);
  });

  it("tiene nombres en español e inglés para estilos y acompañamientos", () => {
    for (const item of [...pairingStyles, ...pairingAccompaniments]) {
      expect(item.names.es.trim().length).toBeGreaterThan(0);
      expect(item.names.en.trim().length).toBeGreaterThan(0);
    }
  });
});
