"use server";

import { revalidatePath } from "next/cache";
import { getCurrentUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { normalizeIngredientName } from "@/lib/ingredients/normalize";

type ActionResult = { ok: true } | { ok: false; error: string };

function parseQuantity(raw: unknown): number | null | "invalid" {
  if (raw === null || raw === undefined || raw === "") {
    return null;
  }

  const value = Number(raw);

  if (!Number.isFinite(value) || value < 0) {
    return "invalid";
  }

  return value;
}

export async function addPantryItem(input: {
  name: string;
  quantity?: string;
  unit?: string;
}): Promise<ActionResult> {
  const user = await getCurrentUser();

  if (!user) {
    return { ok: false, error: "unauthorized" };
  }

  const name = input.name?.trim();

  if (!name) {
    return { ok: false, error: "invalid_name" };
  }

  const quantity = parseQuantity(input.quantity);

  if (quantity === "invalid") {
    return { ok: false, error: "invalid_quantity" };
  }

  const supabase = await createClient();
  const { error } = await supabase.rpc("add_pantry_item", {
    p_name: name,
    p_normalized_name: normalizeIngredientName(name),
    p_quantity: quantity,
    p_unit: input.unit?.trim() || null,
  });

  if (error) {
    return { ok: false, error: "failed" };
  }

  revalidatePath("/pantry");

  return { ok: true };
}

export async function updatePantryItem(input: {
  id: string;
  quantity?: string;
}): Promise<ActionResult> {
  const user = await getCurrentUser();

  if (!user) {
    return { ok: false, error: "unauthorized" };
  }

  const quantity = parseQuantity(input.quantity);

  if (quantity === "invalid") {
    return { ok: false, error: "invalid_quantity" };
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("pantry_items")
    .update({ quantity })
    .eq("id", input.id)
    .eq("user_id", user.id);

  if (error) {
    return { ok: false, error: "failed" };
  }

  revalidatePath("/pantry");

  return { ok: true };
}

export async function deletePantryItem(id: string): Promise<ActionResult> {
  const user = await getCurrentUser();

  if (!user) {
    return { ok: false, error: "unauthorized" };
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("pantry_items")
    .delete()
    .eq("id", id)
    .eq("user_id", user.id);

  if (error) {
    return { ok: false, error: "failed" };
  }

  revalidatePath("/pantry");

  return { ok: true };
}
