"use client";

import { useTranslations } from "next-intl";
import { formatQuantity } from "@/lib/recipes/scale";
import type { CookingSession } from "@/lib/cooking/session";
import type { CookingRecipe } from "@/types/service-mode";
import { cn } from "@/lib/cn";

export function ServiceMise({
  recipe,
  session,
  adjusted,
  onToggleIngredient,
  onToggleEquipment,
}: {
  recipe: CookingRecipe;
  session: CookingSession;
  adjusted: boolean;
  onToggleIngredient: (ingredientId: string) => void;
  onToggleEquipment: (equipment: string) => void;
}) {
  const t = useTranslations("cook");
  const checkedCount =
    session.checkedIngredients.length + session.checkedEquipment.length;
  const totalMise = recipe.ingredients.length + recipe.equipment.length;

  return (
    <aside className="rounded-card border border-line bg-surface p-6">
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="font-display text-xl tracking-[-0.02em] text-ink">
          {t("miseEnPlace")}
        </h2>
        <span className="font-mono text-xs text-ink-muted">
          {t("miseProgress", {
            checked: checkedCount,
            total: totalMise,
          })}
        </span>
      </div>

      {recipe.servings !== null ? (
        <p className="mt-1 text-xs text-ink-muted">
          {t("servings", { count: recipe.servings })}
          {adjusted ? ` · ${t("adjusted")}` : null}
        </p>
      ) : null}

      <ul className="mt-4">
        {recipe.ingredients.map((ingredient) => {
          const checked = session.checkedIngredients.includes(
            ingredient.id,
          );

          return (
            <li
              key={ingredient.id}
              className="border-b border-line py-2.5 last:border-0"
            >
              <label className="flex cursor-pointer items-center gap-3">
                <input
                  checked={checked}
                  className={cn(
                    "size-4 accent-accent",
                    checked ? "opacity-100" : "opacity-70",
                  )}
                  onChange={() => onToggleIngredient(ingredient.id)}
                  type="checkbox"
                />
                <span
                  className={cn(
                    "flex-1 text-sm",
                    checked ? "text-ink-muted line-through" : "text-ink",
                  )}
                >
                  {ingredient.name}
                </span>
                <span className="font-mono text-[11px] text-ink-muted">
                  {ingredient.quantity !== null
                    ? formatQuantity(ingredient.quantity, ingredient.unit)
                    : (ingredient.note ?? "")}
                </span>
              </label>
            </li>
          );
        })}
      </ul>

      {recipe.equipment.length > 0 ? (
        <div className="mt-6">
          <h3 className="font-mono text-[10px] uppercase tracking-[0.18em] text-ink-muted">
            {t("equipment")}
          </h3>
          <ul className="mt-2">
            {recipe.equipment.map((item) => {
              const checked = session.checkedEquipment.includes(item);

              return (
                <li
                  key={item}
                  className="border-b border-line py-2.5 last:border-0"
                >
                  <label className="flex cursor-pointer items-center gap-3">
                    <input
                      checked={checked}
                      className={cn(
                        "size-4 accent-accent",
                        checked ? "opacity-100" : "opacity-70",
                      )}
                      onChange={() => onToggleEquipment(item)}
                      type="checkbox"
                    />
                    <span
                      className={cn(
                        "flex-1 text-sm",
                        checked
                          ? "text-ink-muted line-through"
                          : "text-ink",
                      )}
                    >
                      {item}
                    </span>
                  </label>
                </li>
              );
            })}
          </ul>
        </div>
      ) : null}
    </aside>
  );
}
