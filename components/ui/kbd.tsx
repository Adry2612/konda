import type { HTMLAttributes } from "react";
import { cn } from "@/lib/cn";

export function Kbd({ className, ...props }: HTMLAttributes<HTMLElement>) {
  return (
    <kbd
      className={cn(
        "inline-flex h-6 min-w-6 items-center justify-center rounded-[4px] border border-line bg-raised px-1.5 font-mono text-[11px] text-ink-muted",
        className,
      )}
      {...props}
    />
  );
}
