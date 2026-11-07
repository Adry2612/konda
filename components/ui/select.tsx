import { CaretDown } from "@phosphor-icons/react";
import type { SelectHTMLAttributes } from "react";
import { cn } from "@/lib/cn";

export type SelectProps = SelectHTMLAttributes<HTMLSelectElement>;

/**
 * Selector nativo con un indicador propio y espacio reservado a la derecha.
 * El texto nunca se dibuja debajo del chevron, también con opciones largas.
 */
export function Select({ className, children, ...props }: SelectProps) {
  return (
    <div className="relative inline-flex max-w-full">
      <select
        className={cn(
          "w-full appearance-none rounded-control border border-line bg-canvas pl-3 pr-10 text-sm text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-canvas",
          className,
        )}
        {...props}
      >
        {children}
      </select>
      <CaretDown
        aria-hidden="true"
        className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-ink-muted"
        size={14}
        weight="bold"
      />
    </div>
  );
}
