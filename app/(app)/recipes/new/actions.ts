"use server";

import { revalidatePath } from "next/cache";
import { getCurrentUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import {
  recipeDraftWithStyledSchema,
  type RecipeMacros,
} from "@/lib/schemas/recipe";
import { normalizeIngredientName } from "@/lib/ingredients/normalize";
import { normalizeEquipment } from "@/lib/recipes/equipment";
import { normalizeTags } from "@/lib/recipes/tags";
import { capitalizeIngredientName } from "@/lib/recipes/format";
import { parseCoverChoice } from "@/lib/media/cover";
import {
  storeCoverImage,
  storeSourceCoverImage,
  COVER_BUCKET,
} from "@/lib/media/cover-save";
import {
  movePendingCover,
  removePendingCover,
} from "@/lib/media/pending-cover";

export type DuplicateRecipe = { id: string; title: string };

const EMPTY_MACROS: RecipeMacros = {
  kcal: null,
  protein: null,
  carbs: null,
  fat: null,
  estimated: true,
  basis: "per100g",
  totalGrams: null,
};

/**
 * Los borradores abiertos antes de este cambio no traen los campos nuevos.
 * Las macros de esos borradores no declaran su base, así que se guardan como
 * `legacy` y la interfaz las muestra como «valores originales».
 */
function normalizeMacros(raw: unknown): RecipeMacros {
  if (!raw || typeof raw !== "object") {
    return EMPTY_MACROS;
  }

  const macros = raw as Record<string, unknown>;

  return {
    kcal: typeof macros.kcal === "number" ? macros.kcal : null,
    protein: typeof macros.protein === "number" ? macros.protein : null,
    carbs: typeof macros.carbs === "number" ? macros.carbs : null,
    fat: typeof macros.fat === "number" ? macros.fat : null,
    estimated: true,
    basis: macros.basis === "per100g" ? "per100g" : "legacy",
    totalGrams:
      typeof macros.totalGrams === "number" ? macros.totalGrams : null,
  };
}

function firstIngredientName(ingredients: unknown): string | null {
  const names = ingredientNames(ingredients);

  return names.length > 0 ? capitalizeIngredientName(names[0]) : null;
}

function ingredientNames(ingredients: unknown): string[] {
  if (!Array.isArray(ingredients)) {
    return [];
  }

  return ingredients.flatMap((ingredient) => {
    const name =
      ingredient && typeof ingredient === "object"
        ? (ingredient as Record<string, unknown>).name
        : null;

    return typeof name === "string" && name.trim() ? [name.trim()] : [];
  });
}

export async function findDuplicateRecipe(
  sourceUrl: string,
): Promise<DuplicateRecipe | null> {
  const user = await getCurrentUser();

  if (!user) {
    return null;
  }

  const supabase = await createClient();
  const { data } = await supabase
    .from("recipes")
    .select("id,title")
    .eq("user_id", user.id)
    .eq("source_url", sourceUrl)
    .limit(1)
    .maybeSingle();

  return data ?? null;
}

export type SaveRecipeResult =
  | { ok: true; id: string; coverWarning?: true }
  | { ok: false; error: "invalid_draft" | "save_failed" };

export async function saveRecipeDraft(
  input: unknown,
  rawCover: unknown = null,
  pendingId: string | null = null,
): Promise<SaveRecipeResult> {
  const user = await getCurrentUser();

  if (!user) {
    return { ok: false, error: "save_failed" };
  }

  const cover = parseCoverChoice(rawCover);

  const candidate =
    input && typeof input === "object"
      ? (input as Record<string, unknown>)
      : null;
  const hasServings =
    typeof candidate?.servings === "number" &&
    Number.isFinite(candidate.servings);
  const normalized =
    candidate && "ingredients" in candidate
      ? {
          ...candidate,
          category: candidate.category ?? "other",
          foodType: candidate.foodType ?? null,
          isFit: candidate.isFit ?? false,
          waitMinutes: candidate.waitMinutes ?? null,
          servings: hasServings ? candidate.servings : 2,
          servingsEstimated: hasServings
            ? (candidate.servingsEstimated ?? false)
            : true,
          cookingMethod: candidate.cookingMethod ?? "other",
          mainIngredient:
            candidate.mainIngredient ??
            firstIngredientName(candidate.ingredients) ??
            "Otros",
          tags: normalizeTags(candidate.tags),
          equipment: normalizeEquipment(
            candidate.equipment,
            ingredientNames(candidate.ingredients),
          ),
          macros: normalizeMacros(candidate.macros),
          ingredients: Array.isArray(candidate.ingredients)
            ? candidate.ingredients.map((ingredient) =>
                ingredient && typeof ingredient === "object"
                  ? {
                      ...(ingredient as Record<string, unknown>),
                      firstStep:
                        (ingredient as Record<string, unknown>).firstStep ??
                        null,
                    }
                  : ingredient,
              )
            : candidate.ingredients,
        }
      : input;

  const parsed = recipeDraftWithStyledSchema.safeParse(normalized);

  if (!parsed.success) {
    console.error(
      "[save] borrador inválido",
      parsed.error.issues.map((issue) => issue.path.join(".")).join(", "),
    );
    return { ok: false, error: "invalid_draft" };
  }

  const draft = parsed.data;
  const supabase = await createClient();
  let pending: { id: string; cover_path: string | null } | null = null;

  if (pendingId) {
    const { data: pendingRow } = await supabase
      .from("pending_recipes")
      .select("id,cover_path")
      .eq("id", pendingId)
      .eq("user_id", user.id)
      .eq("status", "pending")
      .maybeSingle();

    if (!pendingRow) {
      return { ok: false, error: "save_failed" };
    }

    pending = pendingRow;
  }

  const payload = {
    title: draft.title,
    description: draft.description,
    prepMinutes: draft.prepMinutes,
    cookMinutes: draft.cookMinutes,
    waitMinutes: draft.waitMinutes,
    servings: draft.servings,
    servingsEstimated: draft.servingsEstimated,
    difficulty: draft.difficulty,
    mealType: draft.mealType,
    dishType: draft.dishType,
    foodType: draft.foodType,
    isFit: draft.isFit,
    category: draft.category,
    cookingMethod: draft.cookingMethod,
    mainIngredient: draft.mainIngredient,
    macros: draft.macros,
    tags: draft.tags,
    equipment: draft.equipment,
    tips: draft.tips ?? [],
    sourceUrl: draft.sourceUrl,
    sourceKind: draft.sourceKind,
    coverFrame: cover?.kind === "frame" ? cover.frame : null,
    styled: draft.styled ?? null,
    miseEnPlace: draft.miseEnPlace,
    ingredients: draft.ingredients.map((ingredient) => {
      const name = capitalizeIngredientName(ingredient.name);

      return {
        ...ingredient,
        name,
        firstStep:
          ingredient.firstStep !== null &&
          ingredient.firstStep <= draft.steps.length
            ? ingredient.firstStep
            : null,
        normalizedName: normalizeIngredientName(name),
      };
    }),
    steps: draft.steps,
  };

  const { data, error } = await supabase.rpc("create_recipe", { payload });

  if (error || typeof data !== "string") {
    console.error(
      "[save] create_recipe falló",
      error?.code ?? "sin_codigo",
      error?.message ?? "sin_mensaje",
    );
    return { ok: false, error: "save_failed" };
  }

  let coverWarning = false;

  if (
    !cover &&
    (draft.sourceKind === "tiktok" || draft.sourceKind === "instagram") &&
    draft.sourceThumbnailUrl
  ) {
    try {
      const path = await storeSourceCoverImage(
        supabase,
        user.id,
        data,
        draft.sourceThumbnailUrl,
      );

      if (path) {
        const { error: coverError } = await supabase
          .from("recipes")
          .update({
            cover_frame: null,
            cover_path: path,
            cover_credit: null,
          })
          .eq("id", data)
          .eq("user_id", user.id);

        if (coverError) {
          await supabase.storage.from(COVER_BUCKET).remove([path]);
        }
      }
    } catch {
      // La miniatura es opcional: la receta se guarda sin portada.
    }
  }

  if (cover?.kind === "bank") {
    const stored = await storeCoverImage(
      supabase,
      user.id,
      data,
      cover.candidateId,
    );

    if (!stored) {
      coverWarning = true;
    } else {
      const { error: coverError } = await supabase
        .from("recipes")
        .update({
          cover_frame: null,
          cover_path: stored.path,
          cover_credit: stored.credit,
        })
        .eq("id", data)
        .eq("user_id", user.id);

      if (coverError) {
        await supabase.storage.from(COVER_BUCKET).remove([stored.path]);
        coverWarning = true;
      }
    }
  }

  if (pending) {
    if (pending.cover_path && !cover) {
      const moved = await movePendingCover(
        supabase,
        user.id,
        pending.cover_path,
        data,
      );

      if (!moved) {
        await removePendingCover(supabase, pending.cover_path);
        coverWarning = true;
      } else {
        const { error: coverError } = await supabase
          .from("recipes")
          .update({
            cover_frame: null,
            cover_path: moved,
            cover_credit: null,
          })
          .eq("id", data)
          .eq("user_id", user.id);

        if (coverError) {
          await removePendingCover(supabase, moved);
          coverWarning = true;
        }
      }
    } else if (pending.cover_path) {
      await removePendingCover(supabase, pending.cover_path);
    }

    const { error: pendingError } = await supabase
      .from("pending_recipes")
      .update({
        status: "saved",
        recipe_id: data,
        cover_path: null,
      })
      .eq("id", pending.id)
      .eq("user_id", user.id);

    if (pendingError) {
      console.error(
        "[save] no se pudo marcar la pendiente como guardada",
        pendingError.code ?? "sin_codigo",
      );
    }

    revalidatePath("/recipes/pending");
  }

  revalidatePath("/");

  return coverWarning
    ? { ok: true, id: data, coverWarning: true }
    : { ok: true, id: data };
}
