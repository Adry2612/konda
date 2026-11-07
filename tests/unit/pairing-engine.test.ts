import { describe, expect, it } from "vitest";
import {
  bottlesForBand,
  recommendPairing,
  recommendPairings,
  scoreStyle,
} from "@/lib/pairings/engine";
import { pairingCatalog } from "@/lib/pairings/catalog";
import {
  PRICE_BANDS,
  type DishProfile,
  type PairingCatalog,
  type PairingRecipeCandidate,
  type PairingStyle,
} from "@/lib/pairings/schema";

function profile(overrides: Partial<DishProfile> = {}): DishProfile {
  return {
    weight: 3,
    fat: 2,
    acidity: 2,
    sweetness: 0,
    spice: 0,
    umami: 2,
    smoke: 0,
    salt: 2,
    sauce: false,
    protein: "none",
    course: "main",
    temperature: "hot",
    cuisine: null,
    ...overrides,
  };
}

const friedFish = profile({
  weight: 2,
  fat: 4,
  acidity: 3,
  salt: 3,
  protein: "fish",
  cuisine: "mediterranean",
});

const roastLamb = profile({
  weight: 5,
  fat: 4,
  protein: "meat",
  sauce: true,
  smoke: 2,
  cuisine: "spanish",
});

const spicyCurry = profile({
  weight: 3,
  fat: 3,
  spice: 5,
  sweetness: 1,
  protein: "vegetable",
  sauce: true,
});

const chocolateCake = profile({
  weight: 3,
  fat: 3,
  sweetness: 5,
  protein: "none",
  course: "dessert",
});

const saladCandidate: PairingRecipeCandidate = {
  id: "22222222-2222-4222-8222-222222222222",
  title: "Ensalada verde",
  category: "salads",
  mealType: "lunch",
  dishType: "quick",
  mainIngredient: "Lechuga",
  cookingMethod: "raw",
  tags: [],
  prepMinutes: 10,
  cookMinutes: 0,
};

const dessertCandidate: PairingRecipeCandidate = {
  id: "33333333-3333-4333-8333-333333333333",
  title: "Tarta de chocolate",
  category: "desserts",
  mealType: "snack",
  dishType: "quick",
  mainIngredient: "Chocolate",
  cookingMethod: "oven",
  tags: ["sweet"],
  prepMinutes: 20,
  cookMinutes: 30,
};

const paella = profile({
  weight: 3,
  fat: 2,
  acidity: 2,
  umami: 4,
  salt: 3,
  protein: "fish",
  cuisine: "mediterranean",
});

describe("motor de maridaje", () => {
  it("es determinista para el mismo perfil y catálogo", () => {
    const first = recommendPairing(friedFish);
    const second = recommendPairing(friedFish);

    expect(second).toEqual(first);
  });

  it("cada estilo recomendado lleva al menos un motivo", () => {
    const recommendation = recommendPairing(roastLamb);

    for (const style of recommendation.styles) {
      expect(style.reasons.length).toBeGreaterThan(0);
      expect(style.reasons[0].rule.length).toBeGreaterThan(0);
    }
  });

  it("el precio de las botellas no altera la puntuación del estilo", () => {
    const movedCatalog: PairingCatalog = {
      ...pairingCatalog,
      bottles: pairingCatalog.bottles.map((bottle) => ({
        ...bottle,
        priceBand: "over100",
      })),
    };

    const original = recommendPairing(friedFish);
    const moved = recommendPairing(friedFish, { catalog: movedCatalog });

    expect(moved.styles.map((style) => [style.styleId, style.score])).toEqual(
      original.styles.map((style) => [style.styleId, style.score]),
    );
  });

  it("construye una escalera con una fila por banda", () => {
    const recommendation = recommendPairing(roastLamb);

    expect(recommendation.ladder).toHaveLength(PRICE_BANDS.length);
    expect(recommendation.ladder.map((row) => row.band)).toEqual(PRICE_BANDS);
    expect(recommendation.ladder.some((row) => row.bottle !== null)).toBe(true);
  });

  it("usa un estilo alternativo cuando el primero no tiene esa banda", () => {
    const styleA: PairingStyle = {
      id: "a",
      kind: "wine",
      wineColor: "red",
      names: { es: "A", en: "A" },
      grapes: [],
      regions: [],
      alcohol: true,
      traits: {
        body: 5,
        acidity: 3,
        tannin: 4,
        sweetness: 0,
        bubbles: 0,
        alcohol: 3,
        aroma: 4,
      },
      servingTemperatureCelsius: 18,
      glass: null,
      cuisines: ["spanish"],
    };
    const styleB: PairingStyle = {
      ...styleA,
      id: "b",
      names: { es: "B", en: "B" },
      traits: { ...styleA.traits, body: 4 },
    };
    const catalog: PairingCatalog = {
      version: "test",
      styles: [styleA, styleB],
      bottles: [
        {
          id: "a-under",
          styleId: "a",
          name: "A",
          winery: "A",
          region: null,
          grape: null,
          ean: "8410261271101",
          priceBand: "under5",
          vintageSensitive: false,
          retailers: [],
          verifiedAt: "2026-11-06",
          reviewedAt: "2026-11-06",
        },
        {
          id: "b-over",
          styleId: "b",
          name: "B",
          winery: "B",
          region: null,
          grape: null,
          ean: "8410537200422",
          priceBand: "over100",
          vintageSensitive: false,
          retailers: [],
          verifiedAt: "2026-11-06",
          reviewedAt: "2026-11-06",
        },
      ],
      accompaniments: pairingCatalog.accompaniments,
    };

    const recommendation = recommendPairing(roastLamb, { catalog });
    const under = recommendation.ladder.find((row) => row.band === "under5");
    const over = recommendation.ladder.find((row) => row.band === "over100");
    const empty = recommendation.ladder.find((row) => row.band === "50to100");

    expect(under?.styleId).toBe("a");
    expect(over?.styleId).toBe("b");
    expect(over?.alternative).toBe(true);
    expect(empty?.bottle).toBeNull();
  });

  it("siempre ofrece una bebida sin alcohol", () => {
    const recommendation = recommendPairing(spicyCurry);

    expect(recommendation.alcoholFree.alcohol).toBe(false);
    expect(recommendation.alcoholFree.reasons.length).toBeGreaterThan(0);
  });

  it("incluye cerveza 0,0 y refrescos entre las opciones sin alcohol", () => {
    const recommendation = recommendPairing(friedFish);
    const ids = recommendation.alcoholFreeStyles.map((style) => style.styleId);

    expect(ids).toContain("cerveza-sin-alcohol");
    expect(ids).toContain("refresco");
  });

  it("no inventa acompañamientos ni postres si no hay recetas", () => {
    for (const dish of [
      friedFish,
      roastLamb,
      spicyCurry,
      chocolateCake,
      paella,
    ]) {
      const recommendation = recommendPairing(dish);

      expect(recommendation.accompaniments).toEqual([]);
      expect(recommendation.desserts).toEqual([]);
    }
  });

  it("usa recetas propias para acompañamientos y postres", () => {
    const fish = recommendPairing(friedFish, {
      recipes: [saladCandidate, dessertCandidate],
    });
    const cake = recommendPairing(chocolateCake, {
      recipes: [saladCandidate, dessertCandidate],
    });

    expect(fish.accompaniments.map((item) => item.title)).toContain(
      "Ensalada verde",
    );
    expect(cake.desserts.map((item) => item.title)).toContain(
      "Tarta de chocolate",
    );
  });

  it("recomienda un acompañamiento neutro cuando encaja", () => {
    const neutral = profile({ weight: 3, fat: 2, protein: "meat" });
    const recommendation = recommendPairing(neutral, {
      recipes: [saladCandidate],
    });

    expect(recommendation.accompaniments.map((item) => item.title)).toContain(
      "Ensalada verde",
    );
  });

  it("excluye la receta principal de las sugerencias", () => {
    const recommendation = recommendPairing(friedFish, {
      recipes: [saladCandidate],
      excludeRecipeId: saladCandidate.id,
    });

    expect(recommendation.accompaniments).toEqual([]);
  });

  it("acierta en los casos de referencia", () => {
    const cases: Array<[DishProfile, string[]]> = [
      [friedFish, ["cava-brut", "cava-brut-nature", "blanco-joven", "blanco-verdejo"]],
      [roastLamb, ["tinto-guarda", "tinto-reserva", "tinto-crianza"]],
      [spicyCurry, ["cerveza-ipa", "cerveza-lager", "sidra-sin-alcohol", "sidra-dulce", "blanco-semidulce"]],
      [chocolateCake, ["pedro-ximenez", "oporto", "jerez-cream"]],
      [paella, ["cava-brut", "cava-brut-nature", "blanco-verdejo", "blanco-chardonnay", "rosado-joven"]],
    ];

    for (const [dish, expected] of cases) {
      const recommendation = recommendPairing(dish);
      const ids = recommendation.styles.map((style) => style.styleId);

      expect(ids.some((id) => expected.includes(id))).toBe(true);
    }
  });

  it("mantiene el caso de un perfil al recibir una lista", () => {
    const single = recommendPairing(roastLamb);
    const [fromList] = recommendPairings([roastLamb]);

    expect(fromList).toEqual(single);
  });

  it("ordena varios perfiles según el orden de menú", () => {
    const starter = profile({ course: "starter", weight: 2 });
    const main = profile({ course: "main", weight: 4 });

    const ordered = recommendPairings([main, starter], {
      order: ["starter", "main"],
    });

    expect(ordered.map((item) => item.profile.course)).toEqual([
      "starter",
      "main",
    ]);
  });

  it("no fuerza un maridaje cuando ningún estilo supera el umbral", () => {
    const recommendation = recommendPairing(friedFish, { threshold: 1.01 });

    expect(recommendation.styles).toEqual([]);
    expect(recommendation.moderateFit).toBe(true);
    expect(recommendation.alcoholFree.alcohol).toBe(false);
    expect(recommendation.accompaniments).toEqual([]);
    expect(recommendation.desserts).toEqual([]);
  });

  it("separa las botellas de un estilo por banda", () => {
    const recommendation = recommendPairing(roastLamb);
    const top = recommendation.styles[0];

    expect(top).toBeDefined();
    expect(bottlesForBand(top, "under5").every((bottle) => bottle.priceBand === "under5")).toBe(true);
  });

  it("la puntuación queda entre 0 y 1", () => {
    for (const style of pairingCatalog.styles) {
      const scored = scoreStyle(chocolateCake, style);

      expect(scored.score).toBeGreaterThanOrEqual(0);
      expect(scored.score).toBeLessThanOrEqual(1);
    }
  });
});
