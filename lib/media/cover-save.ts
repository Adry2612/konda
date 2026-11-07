import type { SupabaseClient } from "@supabase/supabase-js";
import { coverCreditFromCandidate, type CoverCredit } from "@/lib/media/cover";
import {
  downloadCoverImage,
  type CoverImageFile,
} from "@/lib/media/cover-storage";
import { fetchImageCandidate } from "@/lib/media/search";

export const COVER_BUCKET = "recipe-covers";

/**
 * CDN desde los que `yt-dlp` devuelve la miniatura de un vídeo social. Se
 * limitan a `https` y a estos sufijos para no descargar cualquier URL.
 */
const SOCIAL_COVER_HOSTS = [
  "tiktokcdn.com",
  "tiktokcdn-eu.com",
  "tiktokcdn-us.com",
  "cdninstagram.com",
  "fbcdn.net",
] as const;

export type StoredCover = {
  path: string;
  credit: CoverCredit;
};

export function isAllowedSocialCoverUrl(raw: string): boolean {
  try {
    const url = new URL(raw);

    if (url.protocol !== "https:") {
      return false;
    }

    const host = url.hostname.toLowerCase().replace(/\.$/, "");

    return SOCIAL_COVER_HOSTS.some(
      (suffix) => host === suffix || host.endsWith(`.${suffix}`),
    );
  } catch {
    return false;
  }
}

/**
 * Descarga la miniatura de una fuente social y la guarda como portada. Solo se
 * usa cuando no hay una portada elegida; cualquier fallo devuelve `null` y la
 * receta se guarda sin imagen.
 */
export async function storeSourceCoverImage(
  supabase: SupabaseClient,
  userId: string,
  recipeId: string,
  rawUrl: string,
): Promise<string | null> {
  if (!isAllowedSocialCoverUrl(rawUrl)) {
    return null;
  }

  const image = await downloadCoverImage(rawUrl);

  if (!image) {
    return null;
  }

  const path = `${userId}/${recipeId}.${image.extension}`;
  const { error } = await supabase.storage
    .from(COVER_BUCKET)
    .upload(path, image.bytes, {
      contentType: image.contentType,
      upsert: true,
    });

  return error ? null : path;
}

/**
 * Guarda una imagen ya resuelta en la ruta definitiva de una receta. Se usa
 * para reparar la portada de una receta guardada sin volver a descargarla.
 */
export async function storeCoverFile(
  supabase: SupabaseClient,
  userId: string,
  recipeId: string,
  image: CoverImageFile,
): Promise<string | null> {
  const path = `${userId}/${recipeId}.${image.extension}`;
  const { error } = await supabase.storage
    .from(COVER_BUCKET)
    .upload(path, image.bytes, {
      contentType: image.contentType,
      upsert: true,
    });

  return error ? null : path;
}

/**
 * Resuelve el candidato contra Openverse, descarga la imagen con los límites
 * de tamaño, tipo y host y la sube a la carpeta del usuario. Cualquier fallo
 * devuelve `null`: la receta se guarda sin portada y la interfaz avisa.
 */
export async function storeCoverImage(
  supabase: SupabaseClient,
  userId: string,
  recipeId: string,
  candidateId: string,
): Promise<StoredCover | null> {
  const candidate = await fetchImageCandidate(candidateId);

  if (!candidate) {
    return null;
  }

  const image = await downloadCoverImage(candidate.imageUrl);

  if (!image) {
    return null;
  }

  const path = `${userId}/${recipeId}.${image.extension}`;
  const { error } = await supabase.storage
    .from(COVER_BUCKET)
    .upload(path, image.bytes, {
      contentType: image.contentType,
      upsert: true,
    });

  if (error) {
    return null;
  }

  return { path, credit: coverCreditFromCandidate(candidate) };
}

/** Borra una portada de banco; un fallo no debe romper la acción principal. */
export async function removeCoverImage(
  supabase: SupabaseClient,
  path: string | null,
): Promise<void> {
  if (!path) {
    return;
  }

  await supabase.storage.from(COVER_BUCKET).remove([path]);
}
