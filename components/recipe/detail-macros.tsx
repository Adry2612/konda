"use client";

import { MacroSelector } from "@/components/recipe/macro-selector";
import { useServings } from "@/components/recipe/servings-provider";
import type { RecipeMacros } from "@/lib/schemas/recipe";

export function DetailMacros({
  macros,
  className,
}: {
  macros: RecipeMacros;
  className?: string;
}) {
  const { servings } = useServings();

  return (
    <MacroSelector
      className={className}
      macros={macros}
      servings={servings}
    />
  );
}
