import { cn } from "@/lib/cn";

const sizes = {
  sm: "size-8 text-sm",
  md: "size-12 text-xl",
  lg: "size-16 text-3xl",
} as const;

export type BrandSealProps = {
  size?: keyof typeof sizes;
  decorative?: boolean;
  className?: string;
};

export function BrandSeal({
  size = "md",
  decorative = false,
  className,
}: BrandSealProps) {
  return (
    <span
      role={decorative ? undefined : "img"}
      aria-label={decorative ? undefined : "Konda"}
      aria-hidden={decorative ? true : undefined}
      className={cn(
        "grid shrink-0 place-items-center rounded-control bg-accent font-display leading-none text-on-accent",
        sizes[size],
        className,
      )}
    >
      献
    </span>
  );
}
