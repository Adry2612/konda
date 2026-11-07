"use client";

import { useId } from "react";
import { AnnotatedText } from "@/components/glossary/annotated-text";

/**
 * Bloque de consejos compartido por la revisión y el detalle. La etiqueta se
 * recorta en el borde superior, dentro del bloque, sobre el fondo de la página.
 */
export function RecipeTips({
  tips,
  label,
}: {
  tips: string[];
  label: string;
}) {
  const headingId = useId();

  if (tips.length === 0) {
    return null;
  }

  return (
    <section aria-labelledby={headingId} className="relative mt-14">
      <div
        className="rounded-card bg-accent-ink px-5 pb-6 pt-10 text-accent-deep sm:px-7"
        data-tips-block=""
      >
        <h2
          className="absolute left-5 top-0 z-10 whitespace-nowrap rounded-b-sm bg-canvas px-2 py-1 font-mono text-sm font-medium uppercase leading-none tracking-[0.14em] text-accent-ink sm:left-7"
          id={headingId}
        >
          {label}
        </h2>

        <ul className="space-y-3">
          {tips.map((tip, index) => (
            <li
              className="flex gap-3 text-sm leading-relaxed"
              key={`${tip}-${index}`}
            >
              <span
                aria-hidden="true"
                className="mt-2 h-px w-3 shrink-0 bg-accent-deep/40"
              />
              <span>
                <AnnotatedText text={tip} tone="deep" />
              </span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
