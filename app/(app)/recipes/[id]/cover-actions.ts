"use server";

import { revalidatePath } from "next/cache";
import { getCurrentUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { parseCoverChoice } from "@/lib/media/cover";
import { removeCoverImage, storeCoverImage } from "@/lib/media/cover-save";

export type SetRecipeCoverResult =
  | { ok: true; warning?: "cover_failed" }
  | { ok: false; error: "unauthorized" | "not_found" | "save_failed" };

const RECIPE_ID = /^[A-Za-z0-9-]{8,64}$/;

/**
 * Cambia la portada de una receta existente. Si la nueva es de banco se sube
 * antes de actualizar la fila y se borra la anterior; si la subida falla se
 * conserva la portada actual y se avisa.
 */
export async function setRecipeCover(
  recipeId: string,
  rawChoice: unknown,
): Promise<SetRecipeCoverResult> {
  const user = await getCurrentUser();

  if (!user) {
    return { ok: false, error: "unauthorized" };
  }

  const choice = parseCoverChoice(rawChoice);

  if (!choice || !RECIPE_ID.test(recipeId)) {
    return { ok: false, error: "save_failed" };
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("recipes")
    .select("cover_path")
    .eq("id", recipeId)
    .eq("user_id", user.id)
    .maybeSingle();

  if (error) {
    return { ok: false, error: "save_failed" };
  }

  if (!data) {
    return { ok: false, error: "not_found" };
  }

  const previousPath =
    typeof data.cover_path === "string" ? data.cover_path : null;

  if (choice.kind === "bank") {
    const stored = await storeCoverImage(
      supabase,
      user.id,
      recipeId,
      choice.candidateId,
    );

    if (!stored) {
      return { ok: true, warning: "cover_failed" };
    }

    const { error: updateError } = await supabase
      .from("recipes")
      .update({
        cover_frame: null,
        cover_path: stored.path,
        cover_credit: stored.credit,
      })
      .eq("id", recipeId)
      .eq("user_id", user.id);

    if (updateError) {
      await removeCoverImage(supabase, stored.path);
      return { ok: false, error: "save_failed" };
    }

    if (previousPath !== stored.path) {
      await removeCoverImage(supabase, previousPath);
    }
  } else {
    const { error: updateError } = await supabase
      .from("recipes")
      .update({
        cover_frame: choice.kind === "frame" ? choice.frame : null,
        cover_path: null,
        cover_credit: null,
      })
      .eq("id", recipeId)
      .eq("user_id", user.id);

    if (updateError) {
      return { ok: false, error: "save_failed" };
    }

    await removeCoverImage(supabase, previousPath);
  }

  revalidatePath("/");
  revalidatePath(`/recipes/${recipeId}`);

  return { ok: true };
}
