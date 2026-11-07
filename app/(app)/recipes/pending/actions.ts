"use server";

import { revalidatePath } from "next/cache";
import { getCurrentUser } from "@/lib/auth";
import { removePendingCover } from "@/lib/media/pending-cover";
import { createClient } from "@/lib/supabase/server";

export type PendingActionResult =
  | { ok: true }
  | { ok: false; error: "unauthorized" | "not_found" | "failed" };

export async function discardPendingRecipe(
  id: string,
): Promise<PendingActionResult> {
  const user = await getCurrentUser();

  if (!user) {
    return { ok: false, error: "unauthorized" };
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("pending_recipes")
    .select("id,cover_path")
    .eq("id", id)
    .eq("user_id", user.id)
    .eq("status", "pending")
    .maybeSingle();

  if (error || !data) {
    return { ok: false, error: "not_found" };
  }

  await removePendingCover(supabase, data.cover_path);

  const { error: updateError } = await supabase
    .from("pending_recipes")
    .update({
      status: "discarded",
      cover_path: null,
      recipe_id: null,
    })
    .eq("id", data.id)
    .eq("user_id", user.id);

  if (updateError) {
    return { ok: false, error: "failed" };
  }

  revalidatePath("/recipes/pending");
  revalidatePath("/recipes/new");

  return { ok: true };
}
