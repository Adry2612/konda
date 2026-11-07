"use client";

import Link from "next/link";
import { useServings } from "@/components/recipe/servings-provider";
import { cn } from "@/lib/cn";

export function CookLink({
  id,
  label,
  className,
}: {
  id: string;
  label: string;
  className?: string;
}) {
  const { base, servings } = useServings();
  const adjusted =
    base !== null && servings !== null && servings !== base;
  const href = adjusted
    ? `/recipes/${id}/cook?servings=${servings}`
    : `/recipes/${id}/cook`;

  return (
    <Link className={cn(className)} href={href}>
      {label}
    </Link>
  );
}
