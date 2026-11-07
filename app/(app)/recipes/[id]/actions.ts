"use server";

import { revalidatePath } from "next/cache";
import { getCurrentUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { removeCoverImage } from "@/lib/media/cover-save";

export async function deleteRecipe(
  id: string,
): Promise<{ ok: true } | { ok: false }> {
  const user = await getCurrentUser();

  if (!user) {
    return { ok: false };
  }

  const supabase = await createClient();
  const { data } = await supabase
    .from("recipes")
    .select("cover_path")
    .eq("id", id)
    .eq("user_id", user.id)
    .maybeSingle();

  const { error } = await supabase
    .from("recipes")
    .delete()
    .eq("id", id)
    .eq("user_id", user.id);

  if (error) {
    return { ok: false };
  }

  await removeCoverImage(
    supabase,
    typeof data?.cover_path === "string" ? data.cover_path : null,
  );

  revalidatePath("/");
  revalidatePath(`/recipes/${id}`);

  return { ok: true };
}
