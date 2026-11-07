import type {
  BottleSnapshot,
  DishProfile,
} from "@/lib/pairings/schema";
import type { StoreFilter } from "@/types/pairings-ui";

/** Etiquetas i18n del perfil del plato, en el orden en que se muestran. */
export function profileChips(profile: DishProfile): string[] {
  const chips: string[] = [];
  let weightChip = "profile.weight.medium";

  if (profile.weight >= 4) {
    weightChip = "profile.weight.full";
  } else if (profile.weight <= 1.5) {
    weightChip = "profile.weight.light";
  }

  chips.push(weightChip);

  if (profile.fat >= 3) chips.push("profile.fat");
  if (profile.acidity >= 3) chips.push("profile.acidity");
  if (profile.sweetness >= 3) chips.push("profile.sweetness");
  if (profile.spice >= 3) chips.push("profile.spice");
  if (profile.umami >= 3) chips.push("profile.umami");
  if (profile.smoke >= 3) chips.push("profile.smoke");
  if (profile.salt >= 3) chips.push("profile.salt");
  if (profile.sauce) chips.push("profile.sauce");

  chips.push(`profile.protein.${profile.protein}`);
  chips.push(`profile.course.${profile.course}`);

  return chips;
}

export function formatDate(iso: string, locale: string): string {
  const date = new Date(iso);

  if (Number.isNaN(date.getTime())) {
    return iso;
  }

  return new Intl.DateTimeFormat(locale === "en" ? "en-GB" : "es-ES", {
    dateStyle: "medium",
  }).format(date);
}

export function bottleMatchesStore(
  bottle: BottleSnapshot,
  store: StoreFilter,
): boolean {
  return (
    store === "any" ||
    bottle.retailers.some((retailer) => retailer.retailer === store)
  );
}

/** Extrae el código de error de la respuesta del endpoint de maridajes. */
export function readPairingErrorCode(payload: unknown): string {
  if (
    payload &&
    typeof payload === "object" &&
    "error" in payload &&
    typeof (payload as { error?: unknown }).error === "string"
  ) {
    return (payload as { error: string }).error;
  }

  return "unknown";
}
