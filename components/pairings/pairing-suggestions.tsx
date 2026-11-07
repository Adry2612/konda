import { PairingRecipeCard } from "@/components/pairings/pairing-recipe-card";
import type { RecommendedRecipe } from "@/lib/pairings/schema";

export function PairingSuggestions({
  items,
  label,
  empty,
}: {
  items: RecommendedRecipe[];
  label: string;
  empty: string;
}) {
  if (items.length === 0) {
    return (
      <p className="mt-4 max-w-prose text-sm text-ink-muted">{empty}</p>
    );
  }

  return (
    <ul className="mt-4 grid gap-3 lg:grid-cols-2">
      {items.map((item) => (
        <PairingRecipeCard
          item={item}
          key={item.recipeId}
          label={label}
        />
      ))}
    </ul>
  );
}
