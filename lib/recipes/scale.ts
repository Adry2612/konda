const COUNTABLE_UNITS = new Set([
  "unidad",
  "unidades",
  "ud",
  "uds",
  "diente",
  "dientes",
  "huevo",
  "huevos",
  "rebanada",
  "rebanadas",
  "hoja",
  "hojas",
  "ramita",
  "ramitas",
  "loncha",
  "lonchas",
]);

const SPOON_UNITS = new Set([
  "cucharada",
  "cucharadas",
  "cucharadita",
  "cucharaditas",
  "cda",
  "cdta",
]);

export type ScaledQuantity = {
  quantity: number | null;
  unit: string | null;
};

function round(value: number, decimals = 2): number {
  const factor = 10 ** decimals;
  return Math.round(value * factor) / factor;
}

function normalizeUnit(unit: string | null): string {
  return (unit ?? "").trim().toLowerCase();
}

function massStep(grams: number): number {
  if (grams < 25) return 1;
  if (grams < 100) return 5;
  if (grams <= 500) return 10;
  return 25;
}

/**
 * Escala una cantidad sin tocar la receta guardada. Los redondeos buscan
 * números de cocina: medios huevos, gramos en pasos de 5, 10 o 25 y
 * cucharadas en cuartos.
 */
export function scaleQuantity(
  quantity: number | null,
  unit: string | null,
  factor: number,
): ScaledQuantity {
  if (quantity === null) {
    return { quantity, unit };
  }

  if (!Number.isFinite(factor) || factor <= 0 || factor === 1) {
    return { quantity, unit };
  }

  const normalized = normalizeUnit(unit);
  const scaled = quantity * factor;

  if (COUNTABLE_UNITS.has(normalized)) {
    return {
      quantity: Math.max(0.5, Math.round(scaled * 2) / 2),
      unit,
    };
  }

  if (normalized === "g") {
    if (scaled >= 1000) {
      return { quantity: round(scaled / 1000), unit: "kg" };
    }

    return {
      quantity: Math.round(scaled / massStep(scaled)) * massStep(scaled),
      unit: "g",
    };
  }

  if (normalized === "kg") {
    return { quantity: round(scaled), unit: "kg" };
  }

  if (normalized === "ml") {
    if (scaled >= 1000) {
      return { quantity: round(scaled / 1000), unit: "l" };
    }

    return {
      quantity: Math.round(scaled / massStep(scaled)) * massStep(scaled),
      unit: "ml",
    };
  }

  if (normalized === "l") {
    return { quantity: round(scaled), unit: "l" };
  }

  if (SPOON_UNITS.has(normalized)) {
    return {
      quantity: Math.max(0.25, Math.round(scaled * 4) / 4),
      unit,
    };
  }

  return { quantity: round(scaled), unit };
}

export function scaleIngredient<T extends ScaledQuantity>(
  ingredient: T,
  factor: number,
): T {
  const scaled = scaleQuantity(ingredient.quantity, ingredient.unit, factor);

  return { ...ingredient, ...scaled };
}

const FRACTIONS: Record<string, string> = {
  "0.25": "1/4",
  "0.5": "1/2",
  "0.75": "3/4",
};

/** Número con coma decimal española y sin ceros sobrantes. */
export function formatDecimal(value: number): string {
  return round(value).toFixed(2).replace(/\.?0+$/, "").replace(".", ",");
}

function formatFraction(value: number): string {
  const rounded = round(value);
  const whole = Math.floor(rounded);
  const fraction = round(rounded - whole);
  const label = FRACTIONS[String(fraction)];

  if (label) {
    return whole > 0 ? `${whole} ${label}` : label;
  }

  return formatDecimal(rounded);
}

export function formatQuantity(
  quantity: number | null,
  unit: string | null,
): string {
  if (quantity === null) {
    return "";
  }

  const normalized = normalizeUnit(unit);
  const useFractions =
    COUNTABLE_UNITS.has(normalized) || SPOON_UNITS.has(normalized);
  const text = useFractions
    ? formatFraction(quantity)
    : formatDecimal(quantity);

  return unit ? `${text} ${unit}` : text;
}

/** Factor entre las raciones elegidas y las de la receta. */
export function servingsFactor(
  servings: number | null,
  base: number | null,
): number {
  if (
    servings === null ||
    base === null ||
    base < 1 ||
    servings < 1 ||
    servings === base
  ) {
    return 1;
  }

  return servings / base;
}
