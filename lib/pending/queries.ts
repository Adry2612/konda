import { coverPublicUrl } from "@/lib/media/cover";
import { createClient } from "@/lib/supabase/server";

type DbPendingRecipe = {
  id: string;
  title_guess: string;
  source_name: string;
  body: string;
  cover_path: string | null;
  created_at: string;
};

export type PendingRecipeSummary = {
  id: string;
  title: string;
  sourceName: string;
  coverUrl: string | null;
  createdAt: string;
};

export type PendingRecipeDetail = PendingRecipeSummary & {
  body: string;
};

function coverUrl(path: string | null): string | null {
  return coverPublicUrl(process.env.NEXT_PUBLIC_SUPABASE_URL, path);
}

export async function listPendingRecipes(): Promise<PendingRecipeSummary[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("pending_recipes")
    .select("id,title_guess,source_name,cover_path,created_at")
    .eq("status", "pending")
    .order("created_at", { ascending: false });

  if (error || !data) {
    return [];
  }

  return (data as DbPendingRecipe[]).map((row) => ({
    id: row.id,
    title: row.title_guess,
    sourceName: row.source_name,
    coverUrl: coverUrl(row.cover_path),
    createdAt: row.created_at,
  }));
}

export async function countPendingRecipes(): Promise<number> {
  const supabase = await createClient();
  const { count, error } = await supabase
    .from("pending_recipes")
    .select("id", { count: "exact", head: true })
    .eq("status", "pending");

  return error ? 0 : (count ?? 0);
}

export async function getPendingRecipe(
  id: string,
): Promise<PendingRecipeDetail | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("pending_recipes")
    .select("id,title_guess,source_name,body,cover_path,created_at")
    .eq("id", id)
    .eq("status", "pending")
    .maybeSingle();

  if (error || !data) {
    return null;
  }

  const row = data as DbPendingRecipe;

  return {
    id: row.id,
    title: row.title_guess,
    sourceName: row.source_name,
    body: row.body,
    coverUrl: coverUrl(row.cover_path),
    createdAt: row.created_at,
  };
}
