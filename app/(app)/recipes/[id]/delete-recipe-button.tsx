"use client";

import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { deleteRecipe } from "./actions";

export function DeleteRecipeButton({ id }: { id: string }) {
  const t = useTranslations("recipe");
  const router = useRouter();
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function handleDelete() {
    startTransition(async () => {
      const result = await deleteRecipe(id);

      if (!result.ok) {
        setError(t("deleteFailed"));
        return;
      }

      router.push("/");
      router.refresh();
    });
  }

  if (!confirming) {
    return (
      <Button
        onClick={() => {
          setError(null);
          setConfirming(true);
        }}
        type="button"
        variant="danger"
      >
        {t("delete")}
      </Button>
    );
  }

  return (
    <div className="w-full rounded-card border border-accent/40 bg-accent-soft p-4">
      <p className="text-sm font-medium text-ink">{t("deleteTitle")}</p>
      <p className="mt-1 text-sm text-ink-muted">{t("deleteBody")}</p>

      {error ? (
        <p className="mt-2 text-sm text-accent-ink" role="alert">
          {error}
        </p>
      ) : null}

      <div className="mt-3 flex flex-wrap gap-2">
        <Button
          disabled={pending}
          onClick={handleDelete}
          size="sm"
          type="button"
          variant="danger"
        >
          {t("deleteConfirm")}
        </Button>
        <Button
          onClick={() => setConfirming(false)}
          size="sm"
          type="button"
          variant="ghost"
        >
          {t("deleteCancel")}
        </Button>
      </div>
    </div>
  );
}
