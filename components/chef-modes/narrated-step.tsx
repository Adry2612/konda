"use client";

import { useId, useState } from "react";
import { useTranslations } from "next-intl";
import { AnnotatedText } from "@/components/glossary/annotated-text";
import { getChefCharacter, type ChefModeId } from "@/lib/chef-modes/catalog";
import type { StyledStep } from "@/lib/schemas/recipe";
import { cn } from "@/lib/cn";

/** Paso narrado con el personaje como texto y acceso al texto original. */
export function NarratedStep({
  mode,
  styled,
  original,
  instructionClassName,
}: {
  mode: ChefModeId;
  styled: StyledStep;
  original: string;
  instructionClassName?: string;
}) {
  const t = useTranslations("chefModes");
  const [open, setOpen] = useState(false);
  const originalId = useId();
  const character = getChefCharacter(mode, styled.speaker);
  const name = character ? t(character.nameKey) : styled.speaker;
  const role = character ? t(character.roleKey) : null;

  return (
    <div className="min-w-0">
      <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-accent-ink">
        {name}
        {role ? ` · ${role}` : null}
      </p>
      <p
        className={cn(
          instructionClassName ??
            "mt-1 text-sm leading-relaxed text-ink",
        )}
      >
        <AnnotatedText text={styled.instruction} />
      </p>

      <button
        aria-controls={originalId}
        aria-expanded={open}
        className="mt-1 inline-flex min-h-11 items-center font-mono text-[10px] uppercase tracking-[0.14em] text-ink-muted underline underline-offset-4 transition-colors hover:text-ink"
        onClick={() => setOpen((current) => !current)}
        type="button"
      >
        {open ? t("hideOriginal") : t("showOriginal")}
      </button>

      {open ? (
        <div
          className="mt-2 rounded-control border border-line bg-raised px-3 py-2"
          id={originalId}
        >
          <p className="font-mono text-[9px] uppercase tracking-[0.14em] text-ink-muted">
            {t("originalLabel")}
          </p>
          <p className="mt-1 text-sm leading-relaxed text-ink-muted">
            <AnnotatedText text={original} />
          </p>
        </div>
      ) : null}
    </div>
  );
}
