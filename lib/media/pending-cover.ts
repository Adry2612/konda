import type { SupabaseClient } from "@supabase/supabase-js";
import { COVER_BUCKET } from "@/lib/media/cover-save";
import {
  contentTypeForCoverExtension,
  normalizeCoverContentType,
  type CoverImageFile,
} from "@/lib/media/cover-storage";

export function pendingCoverPath(
  userId: string,
  pendingId: string,
  extension: string,
): string {
  return `${userId}/pending/${pendingId}.${extension}`;
}

/** Guarda la portada de una receta pendiente antes de que exista la receta. */
export async function storePendingCover(
  supabase: SupabaseClient,
  userId: string,
  pendingId: string,
  image: CoverImageFile,
): Promise<string | null> {
  const path = pendingCoverPath(userId, pendingId, image.extension);
  const { error } = await supabase.storage
    .from(COVER_BUCKET)
    .upload(path, image.bytes, {
      contentType: image.contentType,
      upsert: true,
    });

  return error ? null : path;
}

/** Mueve la portada pendiente a la ruta definitiva de la receta. */
export async function movePendingCover(
  supabase: SupabaseClient,
  userId: string,
  sourcePath: string,
  recipeId: string,
): Promise<string | null> {
  const extension = sourcePath.split(".").pop() ?? "jpg";
  const target = `${userId}/${recipeId}.${extension}`;
  const { error } = await supabase.storage
    .from(COVER_BUCKET)
    .move(sourcePath, target);

  if (!error) {
    return target;
  }

  // Algunos backends de almacenamiento fallan al mover entre carpetas. Se
  // copia el objeto para no perder la portada que la persona ya vio.
  try {
    const { data: file, error: downloadError } = await supabase.storage
      .from(COVER_BUCKET)
      .download(sourcePath);

    if (downloadError || !file) {
      return null;
    }

    const contentType =
      normalizeCoverContentType(file.type) ??
      contentTypeForCoverExtension(extension) ??
      "image/jpeg";
    const bytes = await file.arrayBuffer();
    const { error: uploadError } = await supabase.storage
      .from(COVER_BUCKET)
      .upload(target, bytes, { contentType, upsert: true });

    if (uploadError) {
      return null;
    }

    await supabase.storage.from(COVER_BUCKET).remove([sourcePath]);

    return target;
  } catch {
    return null;
  }
}

export async function removePendingCover(
  supabase: SupabaseClient,
  path: string | null,
): Promise<void> {
  if (!path) {
    return;
  }

  await supabase.storage.from(COVER_BUCKET).remove([path]);
}
