import { z } from "zod";

export const PAIRING_PROFILE_VERSION = 2;
export const PAIRING_CATALOG_VERSION = "2026-11-06.3";
export const PAIRING_SCORE_THRESHOLD = 0.55;
export const MAX_RECOMMENDED_STYLES = 3;
export const MAX_ACCOMPANIMENTS = 6;

export const PRICE_BANDS = [
  "under5",
  "5to10",
  "10to25",
  "25to50",
  "50to100",
  "over100",
] as const;

export const priceBandSchema = z.enum(PRICE_BANDS);
export type PriceBand = z.infer<typeof priceBandSchema>;

export const RETAILERS = ["mercadona", "lidl", "other"] as const;
export const retailerSchema = z.enum(RETAILERS);
export type Retailer = z.infer<typeof retailerSchema>;

export const STYLE_KINDS = [
  "wine",
  "beer",
  "cider",
  "cocktail",
  "alcohol_free",
] as const;
export const styleKindSchema = z.enum(STYLE_KINDS);
export type StyleKind = z.infer<typeof styleKindSchema>;

export const WINE_COLORS = [
  "red",
  "white",
  "rose",
  "sparkling",
  "sweet",
  "fortified",
] as const;
export const wineColorSchema = z.enum(WINE_COLORS);
export type WineColor = z.infer<typeof wineColorSchema>;

export const PROTEINS = [
  "fish",
  "meat",
  "poultry",
  "vegetable",
  "legume",
  "egg",
  "none",
] as const;
export const proteinSchema = z.enum(PROTEINS);
export type Protein = z.infer<typeof proteinSchema>;

export const COURSES = ["starter", "main", "dessert"] as const;
export const courseSchema = z.enum(COURSES);
export type Course = z.infer<typeof courseSchema>;

export const DISH_TEMPERATURES = ["hot", "cold", "room"] as const;
export const dishTemperatureSchema = z.enum(DISH_TEMPERATURES);
export type DishTemperature = z.infer<typeof dishTemperatureSchema>;

export const ACCOMPANIMENT_KINDS = [
  "side",
  "bread",
  "salad",
  "sauce",
  "snack",
  "dessert",
] as const;
export const accompanimentKindSchema = z.enum(ACCOMPANIMENT_KINDS);
export type AccompanimentKind = z.infer<typeof accompanimentKindSchema>;

const scoreSchema = z.number().min(0).max(5);
const dateSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);

/**
 * El perfil describe el plato, no la bebida. Todos los campos gustativos van
 * de 0 a 5; el motor solo recibe estos números, nunca texto libre.
 */
export const dishProfileSchema = z.object({
  weight: scoreSchema,
  fat: scoreSchema,
  acidity: scoreSchema,
  sweetness: scoreSchema,
  spice: scoreSchema,
  umami: scoreSchema,
  smoke: scoreSchema,
  salt: scoreSchema,
  sauce: z.boolean(),
  protein: proteinSchema,
  course: courseSchema,
  temperature: dishTemperatureSchema,
  cuisine: z.string().trim().min(1).max(40).nullable(),
});

export type DishProfile = z.infer<typeof dishProfileSchema>;

export const styleTraitsSchema = z.object({
  body: scoreSchema,
  acidity: scoreSchema,
  tannin: scoreSchema,
  sweetness: scoreSchema,
  bubbles: scoreSchema,
  alcohol: scoreSchema,
  aroma: scoreSchema,
});

export type StyleTraits = z.infer<typeof styleTraitsSchema>;

export const styleNamesSchema = z.object({
  es: z.string().trim().min(1).max(80),
  en: z.string().trim().min(1).max(80),
});

export const pairingStyleSchema = z.object({
  id: z.string().trim().min(1).max(60),
  kind: styleKindSchema,
  wineColor: wineColorSchema.nullable(),
  names: styleNamesSchema,
  grapes: z.array(z.string().trim().min(1).max(60)).max(6).default([]),
  regions: z.array(z.string().trim().min(1).max(60)).max(6).default([]),
  alcohol: z.boolean(),
  traits: styleTraitsSchema,
  servingTemperatureCelsius: z.number().int().min(0).max(30).nullable(),
  glass: z.string().trim().min(1).max(60).nullable(),
  cuisines: z.array(z.string().trim().min(1).max(40)).max(6).default([]),
});

export type PairingStyle = z.infer<typeof pairingStyleSchema>;

export const retailerReferenceSchema = z.object({
  retailer: retailerSchema,
  verifiedAt: dateSchema,
  source: z.string().trim().min(1).max(120),
});

export type RetailerReference = z.infer<typeof retailerReferenceSchema>;

/**
 * EAN-8 y EAN-13 con dígito de control válido. No se aceptan códigos
 * arbitrarios ni URLs.
 */
export function isValidEan(value: string): boolean {
  if (!/^(?:\d{8}|\d{13})$/.test(value)) {
    return false;
  }

  const digits = value.split("").map(Number);
  const check = digits.pop() as number;
  const sum = digits
    .reverse()
    .reduce(
      (total, digit, index) =>
        total + digit * (index % 2 === 0 ? 3 : 1),
      0,
    );

  return (10 - (sum % 10)) % 10 === check;
}

export const eanSchema = z
  .string()
  .trim()
  .refine(isValidEan, { message: "invalid_ean" });

export const bottleSchema = z.object({
  id: z.string().trim().min(1).max(80),
  styleId: z.string().trim().min(1).max(60),
  name: z.string().trim().min(1).max(160),
  winery: z.string().trim().min(1).max(120),
  region: z.string().trim().min(1).max(80).nullable(),
  grape: z.string().trim().min(1).max(80).nullable(),
  ean: eanSchema,
  priceBand: priceBandSchema,
  vintageSensitive: z.boolean().default(false),
  retailers: z.array(retailerReferenceSchema).max(4).default([]),
  verifiedAt: dateSchema.nullable(),
  reviewedAt: dateSchema,
});

export type Bottle = z.infer<typeof bottleSchema>;

export const accompanimentTraitsSchema = z.object({
  weight: scoreSchema,
  acidity: scoreSchema,
  freshness: scoreSchema,
  richness: scoreSchema,
  crunch: scoreSchema,
  sweetness: scoreSchema,
});

export type AccompanimentTraits = z.infer<typeof accompanimentTraitsSchema>;

export const accompanimentSchema = z.object({
  id: z.string().trim().min(1).max(60),
  kind: accompanimentKindSchema,
  names: styleNamesSchema,
  traits: accompanimentTraitsSchema,
  cuisines: z.array(z.string().trim().min(1).max(40)).max(6).default([]),
});

export type Accompaniment = z.infer<typeof accompanimentSchema>;

export const pairingReasonSchema = z.object({
  rule: z.string().trim().min(1).max(60),
  direction: z.enum(["positive", "negative"]),
  weight: z.number().min(0).max(1),
});

export type PairingReason = z.infer<typeof pairingReasonSchema>;

export const bottleSnapshotSchema = z.object({
  id: z.string().trim().min(1).max(80),
  name: z.string().trim().min(1).max(160),
  winery: z.string().trim().min(1).max(120),
  region: z.string().trim().min(1).max(80).nullable(),
  ean: eanSchema,
  priceBand: priceBandSchema,
  vintageSensitive: z.boolean(),
  retailers: z.array(retailerReferenceSchema).max(4),
  verifiedAt: dateSchema.nullable(),
  reviewedAt: dateSchema,
});

export type BottleSnapshot = z.infer<typeof bottleSnapshotSchema>;

export const recommendedStyleSchema = z.object({
  styleId: z.string().trim().min(1).max(60),
  name: z.string().trim().min(1).max(80),
  kind: styleKindSchema,
  wineColor: wineColorSchema.nullable(),
  alcohol: z.boolean(),
  score: z.number().min(0).max(1),
  traits: styleTraitsSchema,
  grapes: z.array(z.string()).max(6),
  regions: z.array(z.string()).max(6),
  reasons: z.array(pairingReasonSchema).min(1),
  bottles: z.array(bottleSnapshotSchema),
});

export type RecommendedStyle = z.infer<typeof recommendedStyleSchema>;

export const recommendedAccompanimentSchema = z.object({
  id: z.string().trim().min(1).max(60),
  name: z.string().trim().min(1).max(80),
  kind: accompanimentKindSchema,
  score: z.number().min(0).max(1),
  reasons: z.array(pairingReasonSchema).min(1),
});

export type RecommendedAccompaniment = z.infer<
  typeof recommendedAccompanimentSchema
>;

/**
 * Receta de la biblioteca de la persona que puede funcionar como
 * acompañamiento o postre. No se inventan platos: solo se puntúan los suyos.
 */
export const pairingRecipeCandidateSchema = z.object({
  id: z.uuid(),
  title: z.string().trim().min(1).max(160),
  category: z.string().trim().min(1).max(40),
  mealType: z.string().trim().min(1).max(40),
  dishType: z.string().trim().min(1).max(40),
  mainIngredient: z.string().trim().min(1).max(80).nullable(),
  cookingMethod: z.string().trim().min(1).max(40).nullable(),
  tags: z.array(z.string().trim().min(1).max(40)).max(12).default([]),
  prepMinutes: z.number().int().nonnegative().nullable(),
  cookMinutes: z.number().int().nonnegative().nullable(),
});

export type PairingRecipeCandidate = z.infer<
  typeof pairingRecipeCandidateSchema
>;

export const recommendedRecipeSchema = z.object({
  recipeId: z.uuid(),
  title: z.string().trim().min(1).max(160),
  category: z.string().trim().min(1).max(40),
  mealType: z.string().trim().min(1).max(40),
  score: z.number().min(0).max(1),
  reasons: z.array(pairingReasonSchema).min(1),
});

export type RecommendedRecipe = z.infer<typeof recommendedRecipeSchema>;

export const ladderRowSchema = z.object({
  band: priceBandSchema,
  styleId: z.string().trim().min(1).max(60).nullable(),
  styleName: z.string().trim().min(1).max(80).nullable(),
  bottle: bottleSnapshotSchema.nullable(),
  alternative: z.boolean(),
});

export type LadderRow = z.infer<typeof ladderRowSchema>;

export const pairingRecommendationSchema = z.object({
  catalogVersion: z.string().trim().min(1).max(40),
  profileVersion: z.number().int().positive(),
  profile: dishProfileSchema,
  styles: z.array(recommendedStyleSchema).max(MAX_RECOMMENDED_STYLES),
  alcoholFree: recommendedStyleSchema,
  alcoholFreeStyles: z.array(recommendedStyleSchema).max(3).default([]),
  accompaniments: z.array(recommendedRecipeSchema).max(3).default([]),
  desserts: z.array(recommendedRecipeSchema).max(3).default([]),
  ladder: z.array(ladderRowSchema).length(PRICE_BANDS.length),
  moderateFit: z.boolean(),
});

export type PairingRecommendation = z.infer<
  typeof pairingRecommendationSchema
>;

export const pairingCatalogSchema = z.object({
  version: z.string().trim().min(1).max(40),
  styles: z.array(pairingStyleSchema).min(1),
  bottles: z.array(bottleSchema).min(1),
  accompaniments: z.array(accompanimentSchema).min(1),
});

export type PairingCatalog = z.infer<typeof pairingCatalogSchema>;

export const persistedPairingSchema = z.object({
  profile: dishProfileSchema,
  profileVersion: z.number().int().positive(),
  recommendations: pairingRecommendationSchema,
  catalogVersion: z.string().trim().min(1).max(40),
  locale: z.enum(["es", "en"]),
  generatedAt: z.string().trim().min(1),
});

export type PersistedPairing = z.infer<typeof persistedPairingSchema>;
