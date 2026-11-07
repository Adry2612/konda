import {
  MAX_RECOMMENDED_STYLES,
  PAIRING_CATALOG_VERSION,
  PAIRING_PROFILE_VERSION,
  PAIRING_SCORE_THRESHOLD,
  PRICE_BANDS,
  type Accompaniment,
  type Bottle,
  type BottleSnapshot,
  type Course,
  type DishProfile,
  type LadderRow,
  type PairingCatalog,
  type PairingReason,
  type PairingRecipeCandidate,
  type PairingRecommendation,
  type PairingStyle,
  type PriceBand,
  type RecommendedRecipe,
  type RecommendedStyle,
} from "@/lib/pairings/schema";
import { pairingCatalog } from "@/lib/pairings/catalog";

export type RecommendationLocale = "es" | "en";

/** Un acompañamiento o postre puede encajar con menos exigencia que un vino. */
const RECIPE_SCORE_THRESHOLD = 0.5;

export type RecommendOptions = {
  catalog?: PairingCatalog;
  locale?: RecommendationLocale;
  threshold?: number;
  order?: Course[];
  recipes?: PairingRecipeCandidate[];
  excludeRecipeId?: string;
};

type Scored<T> = {
  item: T;
  score: number;
  reasons: PairingReason[];
};

function clamp(value: number, min = 0, max = 1): number {
  return Math.min(max, Math.max(min, value));
}

function round(value: number, decimals = 3): number {
  const factor = 10 ** decimals;
  return Math.round(value * factor) / factor;
}

function localizedName(
  names: { es: string; en: string },
  locale: RecommendationLocale,
): string {
  return locale === "en" ? names.en : names.es;
}

function addReason(
  reasons: PairingReason[],
  rule: string,
  delta: number,
): void {
  if (Math.abs(delta) < 0.02) {
    return;
  }

  reasons.push({
    rule,
    direction: delta > 0 ? "positive" : "negative",
    weight: round(Math.abs(delta)),
  });
}

function withFallbackReason(reasons: PairingReason[]): PairingReason[] {
  return reasons.length > 0
    ? reasons
    : [{ rule: "balanced_fit", direction: "positive", weight: 0.01 }];
}

/**
 * Puntúa un estilo solo con sus rasgos. Las botellas y su precio quedan
 * fuera: cambiar de tramo no altera la recomendación del estilo.
 */
export function scoreStyle(
  profile: DishProfile,
  style: PairingStyle,
): { score: number; reasons: PairingReason[] } {
  const reasons: PairingReason[] = [];
  let score = 0.35;
  const t = style.traits;

  const distance = Math.abs(profile.weight - t.body);
  const weightDelta =
    distance <= 1 ? 0.2 - distance * 0.05 : -0.08 - (distance - 2) * 0.05;
  score += weightDelta;
  addReason(reasons, "weight_match", weightDelta);

  if (profile.fat >= 3) {
    const acidity = (t.acidity - 2) * 0.035;
    score += acidity;
    addReason(reasons, "fat_acidity", acidity);

    if (profile.fat >= 4 && t.bubbles >= 3) {
      score += 0.07;
      addReason(reasons, "fat_bubbles", 0.07);
    }
  }

  switch (profile.protein) {
    case "meat":
      if (t.tannin >= 3) {
        score += 0.1;
        addReason(reasons, "red_meat_tannin", 0.1);
      }
      if (t.body >= 4) {
        score += 0.05;
        addReason(reasons, "red_meat_body", 0.05);
      }
      break;
    case "fish":
      if (t.tannin >= 3) {
        score -= 0.18;
        addReason(reasons, "fish_tannin", -0.18);
      }
      if (t.acidity >= 3) {
        score += 0.07;
        addReason(reasons, "fish_acidity", 0.07);
      }
      break;
    case "poultry":
      if (t.body >= 2 && t.body <= 4) {
        score += 0.06;
        addReason(reasons, "poultry_medium", 0.06);
      }
      break;
    case "vegetable":
    case "legume":
      if (t.acidity >= 3) {
        score += 0.05;
        addReason(reasons, "vegetable_versatility", 0.05);
      }
      break;
    case "egg":
      if (t.bubbles >= 3) {
        score += 0.05;
        addReason(reasons, "egg_bubbles", 0.05);
      }
      break;
    case "none":
      break;
  }

  if (profile.spice >= 3) {
    if (t.alcohol <= 2) {
      score += 0.08;
      addReason(reasons, "spice_low_alcohol", 0.08);
    } else if (t.alcohol >= 3) {
      score -= 0.1;
      addReason(reasons, "spice_alcohol", -0.1);
    }

    if (t.sweetness >= 2) {
      score += 0.06;
      addReason(reasons, "spice_sweetness", 0.06);
    }

    if (t.tannin >= 4) {
      score -= 0.12;
      addReason(reasons, "spice_tannin", -0.12);
    }

    if (style.kind === "beer") {
      score += 0.06;
      addReason(reasons, "spice_beer", 0.06);
    }
  }

  if (profile.course === "dessert" || profile.sweetness >= 3) {
    if (t.sweetness >= profile.sweetness - 0.5) {
      score += 0.15;
      addReason(reasons, "dessert_sweetness", 0.15);
    } else {
      score -= 0.2;
      addReason(reasons, "dessert_dry", -0.2);
    }
  } else if (t.sweetness >= 4) {
    score -= 0.12;
    addReason(reasons, "sweet_with_savory", -0.12);
  }

  if (profile.smoke >= 3) {
    if (t.aroma >= 4) {
      score += 0.08;
      addReason(reasons, "smoke_aroma", 0.08);
    }
    if (t.body >= 4) {
      score += 0.05;
      addReason(reasons, "smoke_body", 0.05);
    }
  }

  if (profile.umami >= 3 && t.body >= 3 && t.aroma >= 3) {
    score += 0.07;
    addReason(reasons, "umami_aging", 0.07);
  }

  if (profile.salt >= 3) {
    if (t.bubbles >= 3) {
      score += 0.07;
      addReason(reasons, "salt_bubbles", 0.07);
    }
    if (t.acidity >= 3) {
      score += 0.05;
      addReason(reasons, "salt_acidity", 0.05);
    }
  }

  if (profile.sauce && t.body >= 3) {
    score += 0.06;
    addReason(reasons, "sauce_body", 0.06);
  }

  if (profile.course === "starter" && t.body <= 2) {
    score += 0.06;
    addReason(reasons, "course_starter", 0.06);
  }

  if (profile.course === "main" && t.body >= 3) {
    score += 0.05;
    addReason(reasons, "course_main", 0.05);
  }

  if (profile.cuisine && style.cuisines.includes(profile.cuisine)) {
    score += 0.05;
    addReason(reasons, "cuisine_bonus", 0.05);
  }

  if (profile.acidity >= 3 && t.acidity >= 3) {
    score += 0.04;
    addReason(reasons, "acidity_match", 0.04);
  }

  return {
    score: round(clamp(score)),
    reasons: withFallbackReason(reasons),
  };
}

export function scoreAccompaniment(
  profile: DishProfile,
  accompaniment: Accompaniment,
): { score: number; reasons: PairingReason[] } {
  const reasons: PairingReason[] = [];
  let score = 0.35;
  const t = accompaniment.traits;

  const distance = Math.abs(profile.weight - t.weight);
  const weightDelta =
    distance <= 1 ? 0.2 - distance * 0.05 : -0.08 - (distance - 2) * 0.05;
  score += weightDelta;
  addReason(reasons, "accompaniment_weight", weightDelta);

  if (profile.fat >= 3) {
    if (t.freshness >= 3) {
      score += 0.07;
      addReason(reasons, "accompaniment_fat", 0.07);
    }
    if (t.acidity >= 3) {
      score += 0.05;
      addReason(reasons, "accompaniment_acidity", 0.05);
    }
    if (t.richness >= 4) {
      score -= 0.05;
      addReason(reasons, "accompaniment_rich", -0.05);
    }
    if (t.crunch >= 3) {
      score += 0.04;
      addReason(reasons, "accompaniment_crunch", 0.04);
    }
  }

  if (profile.spice >= 3) {
    if (t.freshness >= 3) {
      score += 0.08;
      addReason(reasons, "accompaniment_spice", 0.08);
    }
    if (t.richness >= 4) {
      score -= 0.06;
      addReason(reasons, "accompaniment_spice_rich", -0.06);
    }
    if (t.sweetness >= 3) {
      score += 0.04;
      addReason(reasons, "accompaniment_spice_sweet", 0.04);
    }
  }

  if (profile.course === "dessert" || profile.sweetness >= 3) {
    if (t.sweetness >= 4) {
      score += 0.15;
      addReason(reasons, "accompaniment_dessert", 0.15);
    } else {
      score -= 0.15;
      addReason(reasons, "accompaniment_dessert_dry", -0.15);
    }
  }

  if (profile.protein === "fish") {
    if (t.freshness >= 4) {
      score += 0.07;
      addReason(reasons, "accompaniment_fish", 0.07);
    }
    if (t.acidity >= 3) {
      score += 0.05;
      addReason(reasons, "accompaniment_fish_acidity", 0.05);
    }
  }

  if (profile.protein === "meat") {
    if (t.richness >= 3) {
      score += 0.06;
      addReason(reasons, "accompaniment_meat", 0.06);
    }
    if (t.weight >= 3) {
      score += 0.05;
      addReason(reasons, "accompaniment_meat_weight", 0.05);
    }
  }

  if (
    (profile.protein === "vegetable" || profile.protein === "legume") &&
    t.freshness >= 3
  ) {
    score += 0.05;
    addReason(reasons, "accompaniment_vegetable", 0.05);
  }

  if (profile.sauce && accompaniment.kind === "sauce") {
    score += 0.08;
    addReason(reasons, "accompaniment_sauce", 0.08);
  }

  if (profile.course === "starter" && t.weight <= 2) {
    score += 0.06;
    addReason(reasons, "accompaniment_starter", 0.06);
  }

  if (profile.cuisine && accompaniment.cuisines.includes(profile.cuisine)) {
    score += 0.04;
    addReason(reasons, "accompaniment_cuisine", 0.04);
  }

  return {
    score: round(clamp(score)),
    reasons: withFallbackReason(reasons),
  };
}

const DESSERT_TITLE =
  /(tarta|pastel|helado|postre|flan|brownie|galleta|fruta|frutos|chocolate|cacao|mousse|bizcocho|natillas|torrija|arroz con leche|membrillo|yogur)/i;
const SIDE_TITLE =
  /(ensalada|pan|salsa|patata|arroz|verdura|legumbre|guarnici[oó]n|queso|aceituna|hummus|alioli|picada|tomate|pepino|lechuga)/i;
const FRESH_TITLE =
  /(ensalada|verdura|tomate|pepino|lechuga|fruta|frutos|lim[oó]n|yogur)/i;
const RICH_TITLE =
  /(patata|arroz|pan|queso|legumbre|crema|pur[eé]|grat[íi]n)/i;
const SAUCE_TITLE = /(salsa|alioli|hummus|yogur|vinagreta|picada)/i;
const CHOCOLATE_TITLE = /(chocolate|cacao|brownie|tarta)/i;

export function recipeSlot(
  candidate: PairingRecipeCandidate,
): "side" | "dessert" | null {
  if (
    candidate.category === "desserts" ||
    candidate.tags.includes("sweet") ||
    DESSERT_TITLE.test(candidate.title)
  ) {
    return "dessert";
  }

  if (
    ["salads", "sauces", "vegetables", "legumes", "appetizers"].includes(
      candidate.category,
    ) ||
    SIDE_TITLE.test(candidate.title)
  ) {
    return "side";
  }

  return null;
}

/**
 * Puntúa una receta de la biblioteca como acompañamiento o postre. Solo usa
 * metadatos (categoría, título, etiquetas y tiempos); no inventa platos.
 */
export function scoreRecipeCandidate(
  profile: DishProfile,
  candidate: PairingRecipeCandidate,
  slot: "side" | "dessert",
): { score: number; reasons: PairingReason[] } {
  const reasons: PairingReason[] = [];
  let score = 0.45;

  if (slot === "dessert") {
    if (profile.course === "dessert" || profile.sweetness >= 3) {
      score += 0.2;
      addReason(reasons, "recipe_dessert_match", 0.2);
    }

    if (candidate.tags.includes("sweet") || DESSERT_TITLE.test(candidate.title)) {
      score += 0.08;
      addReason(reasons, "recipe_dessert_sweet", 0.08);
    }

    if (FRESH_TITLE.test(candidate.title)) {
      score += 0.08;
      addReason(reasons, "recipe_dessert_fruit", 0.08);
    }

    if (CHOCOLATE_TITLE.test(candidate.title)) {
      const delta = profile.sweetness >= 4 ? 0.08 : 0.03;
      score += delta;
      addReason(reasons, "recipe_dessert_chocolate", delta);
    }

    if (profile.spice >= 3 && FRESH_TITLE.test(candidate.title)) {
      score += 0.06;
      addReason(reasons, "recipe_dessert_fresh", 0.06);
    }

    if (reasons.length === 0) {
      score += 0.05;
      addReason(reasons, "recipe_dessert_balance", 0.05);
    }
  } else {
    const fresh =
      candidate.category === "salads" ||
      candidate.category === "vegetables" ||
      FRESH_TITLE.test(candidate.title);
    const rich =
      candidate.category === "legumes" || RICH_TITLE.test(candidate.title);
    const sauce =
      candidate.category === "sauces" || SAUCE_TITLE.test(candidate.title);

    if (profile.fat >= 3 && fresh) {
      score += 0.12;
      addReason(reasons, "recipe_side_fresh", 0.12);
    }

    if (profile.spice >= 3 && (fresh || sauce)) {
      score += 0.1;
      addReason(reasons, "recipe_side_spice", 0.1);
    }

    if (profile.protein === "fish" && fresh) {
      score += 0.08;
      addReason(reasons, "recipe_side_fish", 0.08);
    }

    if (profile.protein === "meat" && (rich || sauce)) {
      score += 0.08;
      addReason(reasons, "recipe_side_rich", 0.08);
    }

    if (profile.sauce && sauce) {
      score += 0.1;
      addReason(reasons, "recipe_side_sauce", 0.1);
    }

    if (profile.weight >= 4 && rich) {
      score += 0.08;
      addReason(reasons, "recipe_side_hearty", 0.08);
    }

    if (
      profile.weight <= 2 &&
      (fresh || candidate.category === "appetizers")
    ) {
      score += 0.08;
      addReason(reasons, "recipe_side_light", 0.08);
    }

    if (
      profile.course === "starter" &&
      (candidate.category === "appetizers" || candidate.category === "salads")
    ) {
      score += 0.06;
      addReason(reasons, "recipe_side_starter", 0.06);
    }

    if (reasons.length === 0) {
      score += 0.05;
      addReason(reasons, "recipe_side_balance", 0.05);
    }

  }

  return {
    score: round(clamp(score)),
    reasons: withFallbackReason(reasons),
  };
}

function toRecommendedRecipe(
  scored: Scored<PairingRecipeCandidate>,
): RecommendedRecipe {
  return {
    recipeId: scored.item.id,
    title: scored.item.title,
    category: scored.item.category,
    mealType: scored.item.mealType,
    score: scored.score,
    reasons: scored.reasons,
  };
}

function toBottleSnapshot(bottle: Bottle): BottleSnapshot {
  return {
    id: bottle.id,
    name: bottle.name,
    winery: bottle.winery,
    region: bottle.region,
    ean: bottle.ean,
    priceBand: bottle.priceBand,
    vintageSensitive: bottle.vintageSensitive,
    retailers: bottle.retailers,
    verifiedAt: bottle.verifiedAt,
    reviewedAt: bottle.reviewedAt,
  };
}

function priceBandIndex(band: PriceBand): number {
  return PRICE_BANDS.indexOf(band);
}

function sortBottles(bottles: Bottle[]): Bottle[] {
  return [...bottles].sort(
    (a, b) =>
      priceBandIndex(a.priceBand) - priceBandIndex(b.priceBand) ||
      a.id.localeCompare(b.id),
  );
}

function toRecommendedStyle(
  scored: Scored<PairingStyle>,
  bottles: Bottle[],
  locale: RecommendationLocale,
): RecommendedStyle {
  return {
    styleId: scored.item.id,
    name: localizedName(scored.item.names, locale),
    kind: scored.item.kind,
    wineColor: scored.item.wineColor,
    alcohol: scored.item.alcohol,
    score: scored.score,
    traits: scored.item.traits,
    grapes: scored.item.grapes,
    regions: scored.item.regions,
    reasons: scored.reasons,
    bottles: sortBottles(bottles).map(toBottleSnapshot),
  };
}

function buildLadder(
  styles: RecommendedStyle[],
  alcoholFree: RecommendedStyle,
  locale: RecommendationLocale,
): LadderRow[] {
  const candidates = [...styles];

  if (!candidates.some((style) => style.styleId === alcoholFree.styleId)) {
    candidates.push(alcoholFree);
  }

  const topStyleId = styles[0]?.styleId ?? null;

  return PRICE_BANDS.map((band) => {
    for (const style of candidates) {
      const bottle = style.bottles.find((item) => item.priceBand === band);

      if (bottle) {
        return {
          band,
          styleId: style.styleId,
          styleName: style.name,
          bottle,
          alternative: topStyleId !== null && style.styleId !== topStyleId,
        };
      }
    }

    void locale;

    return {
      band,
      styleId: null,
      styleName: null,
      bottle: null,
      alternative: false,
    };
  });
}

function recommendOne(
  profile: DishProfile,
  options: RecommendOptions,
): PairingRecommendation {
  const catalog = options.catalog ?? pairingCatalog;
  const locale = options.locale ?? "es";
  const threshold = options.threshold ?? PAIRING_SCORE_THRESHOLD;

  const bottlesByStyle = new Map<string, Bottle[]>();

  for (const bottle of catalog.bottles) {
    const list = bottlesByStyle.get(bottle.styleId) ?? [];
    list.push(bottle);
    bottlesByStyle.set(bottle.styleId, list);
  }

  const scoredStyles = catalog.styles
    .map((style) => {
      const scored = scoreStyle(profile, style);

      return {
        item: style,
        score: scored.score,
        reasons: scored.reasons,
      } satisfies Scored<PairingStyle>;
    })
    .sort(
      (a, b) =>
        b.score - a.score || a.item.id.localeCompare(b.item.id),
    );

  const recommended = scoredStyles
    .filter((entry) => entry.score >= threshold)
    .slice(0, MAX_RECOMMENDED_STYLES)
    .map((entry) =>
      toRecommendedStyle(
        entry,
        bottlesByStyle.get(entry.item.id) ?? [],
        locale,
      ),
    );

  const bestAlcoholFree = scoredStyles.find(
    (entry) => entry.item.kind === "alcohol_free",
  );

  const alcoholFree = toRecommendedStyle(
    bestAlcoholFree ??
      scoredStyles[scoredStyles.length - 1] ?? {
        item: catalog.styles[0],
        score: 0,
        reasons: [{ rule: "balanced_fit", direction: "positive", weight: 0.01 }],
      },
    bestAlcoholFree
      ? (bottlesByStyle.get(bestAlcoholFree.item.id) ?? [])
      : [],
    locale,
  );

  const alcoholFreeCandidates = scoredStyles.filter(
    (entry) => entry.item.kind === "alcohol_free",
  );
  const alcoholFreeById = new Map(
    alcoholFreeCandidates.map((entry) => [entry.item.id, entry]),
  );
  const selectedAlcoholFree: Scored<PairingStyle>[] = [];

  function addAlcoholFree(id: string | undefined) {
    if (!id) return;

    const entry = alcoholFreeById.get(id);

    if (
      entry &&
      !selectedAlcoholFree.some((item) => item.item.id === entry.item.id)
    ) {
      selectedAlcoholFree.push(entry);
    }
  }

  addAlcoholFree(bestAlcoholFree?.item.id);
  addAlcoholFree("cerveza-sin-alcohol");
  addAlcoholFree("refresco");
  addAlcoholFree("kombucha");
  addAlcoholFree("sidra-sin-alcohol");

  const alcoholFreeStyles =
    selectedAlcoholFree.length > 0
      ? selectedAlcoholFree
          .slice(0, 3)
          .map((entry) =>
            toRecommendedStyle(
              entry,
              bottlesByStyle.get(entry.item.id) ?? [],
              locale,
            ),
          )
      : [alcoholFree];

  const candidates = (options.recipes ?? []).filter(
    (candidate) => candidate.id !== options.excludeRecipeId,
  );

  function scoredBySlot(slot: "side" | "dessert") {
    return candidates
      .filter((candidate) => recipeSlot(candidate) === slot)
      .map((candidate) => {
        const scored = scoreRecipeCandidate(profile, candidate, slot);

        return {
          item: candidate,
          score: scored.score,
          reasons: scored.reasons,
        } satisfies Scored<PairingRecipeCandidate>;
      })
      .filter(
        (entry) =>
          entry.score >= Math.min(threshold, RECIPE_SCORE_THRESHOLD),
      )
      .sort(
        (a, b) =>
          b.score - a.score || a.item.id.localeCompare(b.item.id),
      )
      .slice(0, 3);
  }

  return {
    catalogVersion: catalog.version ?? PAIRING_CATALOG_VERSION,
    profileVersion: PAIRING_PROFILE_VERSION,
    profile,
    styles: recommended,
    alcoholFree,
    alcoholFreeStyles,
    accompaniments: scoredBySlot("side").map(toRecommendedRecipe),
    desserts: scoredBySlot("dessert").map(toRecommendedRecipe),
    ladder: buildLadder(recommended, alcoholFree, locale),
    moderateFit: recommended.length === 0,
  };
}

const COURSE_ORDER: Record<Course, number> = {
  starter: 0,
  main: 1,
  dessert: 2,
};

/**
 * Acepta uno o varios perfiles. Con un solo perfil se comporta como siempre;
 * con varios devuelve una recomendación por plato. El orden de menú es
 * opcional y no altera el resultado de cada plato.
 */
export function recommendPairings(
  profiles: DishProfile | DishProfile[],
  options: RecommendOptions = {},
): PairingRecommendation[] {
  const list = Array.isArray(profiles) ? profiles : [profiles];
  const ordered = options.order
    ? [...list].sort(
        (a, b) =>
          COURSE_ORDER[a.course] - COURSE_ORDER[b.course] ||
          list.indexOf(a) - list.indexOf(b),
      )
    : list;

  return ordered.map((profile) => recommendOne(profile, options));
}

export function recommendPairing(
  profile: DishProfile,
  options: RecommendOptions = {},
): PairingRecommendation {
  return recommendPairings(profile, options)[0];
}

export function bottlesForBand(
  style: RecommendedStyle,
  band: PriceBand,
): BottleSnapshot[] {
  return style.bottles.filter((bottle) => bottle.priceBand === band);
}
