import type { RecipeMacros } from "@/lib/schemas/recipe";

export type MacroView = "per100g" | "serving" | "total";

export type MacroValues = {
  kcal: number | null;
  protein: number | null;
  carbs: number | null;
  fat: number | null;
};

export const MACRO_VIEWS: readonly MacroView[] = [
  "per100g",
  "serving",
  "total",
];

function round1(value: number): number {
  return Math.round(value * 10) / 10;
}

function scale(
  macros: RecipeMacros,
  factor: number,
): MacroValues {
  return {
    kcal: macros.kcal === null ? null : Math.round(macros.kcal * factor),
    protein: macros.protein === null ? null : round1(macros.protein * factor),
    carbs: macros.carbs === null ? null : round1(macros.carbs * factor),
    fat: macros.fat === null ? null : round1(macros.fat * factor),
  };
}

/** Qué vistas puede ofrecer una receta según sus datos disponibles. */
export function availableMacroViews(
  macros: RecipeMacros,
  servings: number | null,
): Record<MacroView, boolean> {
  const hasWeight = macros.basis === "per100g" && macros.totalGrams !== null;
  const hasServings = servings !== null && servings >= 1;

  return {
    per100g: true,
    serving: hasWeight && hasServings,
    total: hasWeight,
  };
}

/**
 * Convierte los macros por 100 g a la vista pedida. Devuelve `null` cuando
 * faltan el peso total o los comensales necesarios, para que la interfaz
 * desactive esa opción en lugar de mostrar una cifra inventada.
 */
export function macrosFor(
  macros: RecipeMacros,
  servings: number | null,
  view: MacroView,
): MacroValues | null {
  if (
    view !== "per100g" &&
    (macros.basis !== "per100g" || macros.totalGrams === null)
  ) {
    return null;
  }

  if (view === "per100g") {
    return scale(macros, 1);
  }

  const totalFactor = macros.totalGrams! / 100;

  if (view === "total") {
    return scale(macros, totalFactor);
  }

  if (servings === null || servings < 1) {
    return null;
  }

  return scale(macros, totalFactor / servings);
}
