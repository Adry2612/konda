"use client";

import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { CoverPicker } from "@/components/recipe/cover-picker";
import { Button } from "@/components/ui/button";
import type { CoverChoice, CoverCredit } from "@/lib/media/cover";
import { setRecipeCover } from "@/app/(app)/recipes/[id]/cover-actions";

export type CoverEditorProps = {
  recipeId: string;
  title: string;
  sourceKind: "youtube" | "text";
  videoId: string | null;
  mainIngredient: string | null;
  initialChoice: CoverChoice | null;
  hasCover: boolean;
  currentCover: { url: string; credit: CoverCredit | null } | null;
};

/**
 * Acción «Elegir portada» del detalle. Abre el mismo selector de la revisión
 * y guarda cada elección con la acción de servidor.
 */
export function CoverEditor({
  recipeId,
  title,
  sourceKind,
  videoId,
  mainIngredient,
  initialChoice,
  hasCover,
  currentCover,
}: CoverEditorProps) {
  const t = useTranslations("cover");
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [value, setValue] = useState<CoverChoice | null>(initialChoice);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function choose(choice: CoverChoice) {
    setValue(choice);
    setError(null);

    startTransition(async () => {
      const result = await setRecipeCover(recipeId, choice);

      if (!result.ok) {
        setError(t("saveFailed"));
        return;
      }

      if (result.warning) {
        setError(t("uploadFailed"));
        return;
      }

      setOpen(false);
      router.refresh();
    });
  }

  return (
    <div>
      <div className="flex flex-wrap items-center gap-2">
        <Button
          disabled={pending}
          onClick={() => setOpen((current) => !current)}
          type="button"
          variant="secondary"
        >
          {hasCover ? t("change") : t("choose")}
        </Button>
        {pending ? (
          <span className="text-xs text-ink-muted" role="status">
            {t("saving")}
          </span>
        ) : null}
      </div>

      {open ? (
        <div className="mt-4 rounded-card border border-line bg-surface p-4">
          <CoverPicker
            currentCover={currentCover}
            mainIngredient={mainIngredient}
            onChange={choose}
            sourceKind={sourceKind}
            title={title}
            value={value}
            videoId={videoId}
          />

          <div className="mt-4 flex justify-end">
            <Button
              disabled={pending}
              onClick={() => setOpen(false)}
              type="button"
              variant="ghost"
            >
              {t("close")}
            </Button>
          </div>

          {error ? (
            <p className="mt-3 text-sm text-ink" role="alert">
              {error}
            </p>
          ) : null}
        </div>
      ) : error ? (
        <p className="mt-2 text-sm text-ink" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}
