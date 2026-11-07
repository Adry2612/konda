#!/usr/bin/env node
/**
 * Verifica los EAN del catálogo contra Open Food Facts.
 *
 * Uso:
 *   node scripts/verify-pairing-bottles.mjs
 *   node scripts/verify-pairing-bottles.mjs --limit 10
 *
 * El informe no modifica el catálogo: la curación de precios, tiendas y
 * fechas sigue siendo manual. Un EAN ausente se marca como `missing` y no
 * debe mostrarse como verificado ni anunciar una tienda.
 */
import { readFileSync } from "node:fs";

const catalogPath = new URL("../lib/pairings/catalog.ts", import.meta.url);
const source = readFileSync(catalogPath, "utf8");
const limitArg = process.argv.indexOf("--limit");
const limit =
  limitArg >= 0 ? Number(process.argv[limitArg + 1]) : Number.POSITIVE_INFINITY;

const entries = [
  ...source.matchAll(
    /id:\s*"([^"]+)"[\s\S]*?name:\s*"([^"]+)"[\s\S]*?ean:\s*"(\d+)"/g,
  ),
]
  .map((match) => ({ id: match[1], name: match[2], ean: match[3] }))
  .slice(0, Number.isFinite(limit) ? limit : undefined);

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function lookup(ean) {
  const url = `https://world.openfoodfacts.org/api/v2/product/${ean}.json?fields=code,product_name,brands,image_front_url`;

  for (let attempt = 0; attempt < 4; attempt += 1) {
    try {
      const response = await fetch(url, {
        headers: { "User-Agent": "KondaPairingCatalog/1.0" },
      });

      if (response.status === 404) {
        return { status: "missing" };
      }

      if (!response.ok) {
        await sleep(3000 * (attempt + 1));
        continue;
      }

      const payload = await response.json();

      if (payload.status === 0) {
        return { status: "missing" };
      }

      return {
        status: payload.product?.image_front_url ? "verified" : "no_image",
        product: payload.product,
      };
    } catch {
      await sleep(3000 * (attempt + 1));
    }
  }

  return { status: "error" };
}

const summary = { verified: 0, no_image: 0, missing: 0, error: 0 };

console.log("status\tean\tcatalog_name\toff_name\tbrands\timage");

for (const entry of entries) {
  const result = await lookup(entry.ean);
  summary[result.status] += 1;

  const product = result.product ?? {};
  console.log(
    [
      result.status,
      entry.ean,
      entry.name,
      product.product_name ?? "",
      product.brands ?? "",
      product.image_front_url ? "yes" : "no",
    ].join("\t"),
  );

  await sleep(900);
}

console.error(
  `\nResumen: ${summary.verified} con foto, ${summary.no_image} sin foto, ${summary.missing} ausentes, ${summary.error} con error.`,
);
