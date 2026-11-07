"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { getCurrentUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { firstMarkdownImage, splitMarkdown } from "@/lib/markdown/blocks";
import type { MarkdownBlock } from "@/lib/markdown/blocks";
import { frontmatterString } from "@/lib/markdown/frontmatter";
import { resolveMarkdownImage } from "@/lib/markdown/images";
import { MAX_MARKDOWN_BYTES } from "@/lib/markdown/limits";
import { contentHash } from "@/lib/markdown/title";
import { coverPublicUrl } from "@/lib/media/cover";
import { COVER_BUCKET, storeCoverFile } from "@/lib/media/cover-save";
import {
  removePendingCover,
  storePendingCover,
} from "@/lib/media/pending-cover";

export type ImportedPendingRecipe = {
  id: string;
  title: string;
  body: string;
  coverUrl: string | null;
};

export type ImportMarkdownResult =
  | {
      ok: true;
      imported: number;
      skipped: number;
      imagesSkipped: number;
      coversRecovered: number;
      truncated: boolean;
      items: ImportedPendingRecipe[];
    }
  | {
      ok: false;
      error:
        | "unauthorized"
        | "invalid_file"
        | "empty"
        | "too_large"
        | "no_recipes"
        | "failed";
    };

function isMarkdownFile(fileName: string): boolean {
  const value = fileName.trim().toLowerCase();

  return value.endsWith(".md") || value.endsWith(".markdown");
}

/** Portada declarada en el bloque o, si no hay, su primera imagen. */
function blockImageReference(block: MarkdownBlock): string | null {
  const keys = [
    "cover",
    "cover_image",
    "coverimage",
    "image",
    "image_url",
    "imageurl",
    "thumbnail",
    "thumbnail_url",
    "banner",
    "hero",
    "featured_image",
    "featured-image",
  ];

  for (const key of keys) {
    const value = frontmatterString(block.frontmatter, key);

    if (value) {
      return value;
    }
  }

  // Un frontmatter mal cerrado no se interpreta, pero la portada declarada
  // sigue siendo una pista útil.
  if (block.body.startsWith("---")) {
    const declared = new RegExp(
      `^\\s*(?:${keys.join("|")})\\s*:\\s*(.+?)\\s*$`,
      "im",
    ).exec(block.body);
    const value = declared?.[1]?.replace(/^["']|["']$/g, "").trim();

    if (value) {
      return value;
    }
  }

  return firstMarkdownImage(block.body);
}

function describeImageReference(value: string): string {
  if (value.toLowerCase().startsWith("data:")) {
    return `${value.slice(0, 32)}…`;
  }

  return value.length > 160 ? `${value.slice(0, 157)}…` : value;
}

/**
 * Una imagen relativa solo se puede descargar si el bloque declara la URL de
 * origen de la receta. Sin base se deja tal cual y se omite con aviso.
 */
function resolvableImageReference(
  reference: string,
  block: MarkdownBlock,
): string {
  if (/^[a-z][a-z0-9+.-]*:/i.test(reference) || reference.startsWith("//")) {
    return reference;
  }

  const base =
    frontmatterString(block.frontmatter, "source") ??
    frontmatterString(block.frontmatter, "source_url") ??
    frontmatterString(block.frontmatter, "url") ??
    frontmatterString(block.frontmatter, "canonical");

  if (!base) {
    return reference;
  }

  try {
    return new URL(reference, base).toString();
  } catch {
    return reference;
  }
}

export async function importMarkdownFile(input: {
  fileName: string;
  text: string;
}): Promise<ImportMarkdownResult> {
  const user = await getCurrentUser();

  if (!user) {
    return { ok: false, error: "unauthorized" };
  }

  if (typeof input.fileName !== "string" || !isMarkdownFile(input.fileName)) {
    return { ok: false, error: "invalid_file" };
  }

  if (typeof input.text !== "string" || !input.text.trim()) {
    return { ok: false, error: "empty" };
  }

  if (new TextEncoder().encode(input.text).byteLength > MAX_MARKDOWN_BYTES) {
    return { ok: false, error: "too_large" };
  }

  const { blocks, truncated } = splitMarkdown(input.text);

  if (blocks.length === 0) {
    return { ok: false, error: "no_recipes" };
  }

  const supabase = await createClient();
  const sourceName = input.fileName.trim().slice(0, 255);
  let imported = 0;
  let skipped = 0;
  let imagesSkipped = 0;
  let coversRecovered = 0;
  let failed = 0;
  const items: ImportedPendingRecipe[] = [];

  for (const block of blocks) {
    const title = block.title?.slice(0, 160);

    if (!title) {
      skipped += 1;
      continue;
    }

    const hash = contentHash(title, block.body);
    const { data: existing } = await supabase
      .from("pending_recipes")
      .select("id,title_guess,body,cover_path,status,recipe_id")
      .eq("user_id", user.id)
      .eq("content_hash", hash)
      .maybeSingle();

    // Una receta ya guardada no se devuelve a la cola: si le falta la portada,
    // se repara directamente sobre la receta para no duplicarla.
    if (existing?.status === "saved" && existing.recipe_id) {
      const { data: recipe } = await supabase
        .from("recipes")
        .select("id,cover_path")
        .eq("id", existing.recipe_id)
        .eq("user_id", user.id)
        .maybeSingle();

      if (recipe) {
        if (!recipe.cover_path) {
          const imageRef = blockImageReference(block);

          if (imageRef) {
            const image = await resolveMarkdownImage(
              resolvableImageReference(imageRef, block),
            );
            const stored = image
              ? await storeCoverFile(supabase, user.id, recipe.id, image)
              : null;

            if (stored) {
              const { error: coverError } = await supabase
                .from("recipes")
                .update({
                  cover_path: stored,
                  cover_frame: null,
                  cover_credit: null,
                })
                .eq("id", recipe.id)
                .eq("user_id", user.id);

              if (coverError) {
                await supabase.storage.from(COVER_BUCKET).remove([stored]);
                imagesSkipped += 1;
              } else {
                coversRecovered += 1;
              }
            } else {
              imagesSkipped += 1;
              console.warn(
                `[markdown] imagen omitida ref=${describeImageReference(imageRef)}`,
              );
            }
          }
        }

        skipped += 1;
        continue;
      }
    }

    const id = existing?.id ?? randomUUID();
    let coverPath = existing?.cover_path ?? null;

    // La imagen se resuelve también al reimportar una pendiente o una
    // descartada: si la fila anterior no tenía portada, esta vez puede
    // recuperarla.
    if (!coverPath) {
      const imageRef = blockImageReference(block);

      if (imageRef) {
        const image = await resolveMarkdownImage(
          resolvableImageReference(imageRef, block),
        );

        if (image) {
          coverPath = await storePendingCover(supabase, user.id, id, image);
        }

        if (!coverPath) {
          imagesSkipped += 1;
          console.warn(
            `[markdown] imagen omitida ref=${describeImageReference(imageRef)}`,
          );
        }
      }
    }

    if (existing?.status === "pending") {
      if (coverPath && coverPath !== existing.cover_path) {
        const { error: coverError } = await supabase
          .from("pending_recipes")
          .update({ cover_path: coverPath })
          .eq("id", existing.id)
          .eq("user_id", user.id);

        if (coverError) {
          await removePendingCover(supabase, coverPath);
          coverPath = existing.cover_path;
        }
      }

      items.push({
        id: existing.id,
        title: existing.title_guess,
        body: block.body,
        coverUrl: coverPublicUrl(
          process.env.NEXT_PUBLIC_SUPABASE_URL,
          coverPath,
        ),
      });
      skipped += 1;
      continue;
    }

    if (existing) {
      // Volver a importar una receta guardada o descartada la devuelve a la
      // cola reutilizando la misma fila (la huella es única por cuenta).
      const { error } = await supabase
        .from("pending_recipes")
        .update({
          status: "pending",
          recipe_id: null,
          source_name: sourceName,
          title_guess: title,
          body: block.body,
          cover_path: coverPath,
        })
        .eq("id", existing.id)
        .eq("user_id", user.id);

      if (error) {
        if (coverPath && coverPath !== existing.cover_path) {
          await removePendingCover(supabase, coverPath);
        }

        skipped += 1;
        failed += 1;
        continue;
      }

      imported += 1;
      items.push({
        id: existing.id,
        title,
        body: block.body,
        coverUrl: coverPublicUrl(
          process.env.NEXT_PUBLIC_SUPABASE_URL,
          coverPath,
        ),
      });
      continue;
    }

    const { error } = await supabase.from("pending_recipes").insert({
      id,
      user_id: user.id,
      source_name: sourceName,
      title_guess: title,
      body: block.body,
      cover_path: coverPath,
      content_hash: hash,
      status: "pending",
    });

    if (error) {
      if (coverPath) {
        await removePendingCover(supabase, coverPath);
      }

      skipped += 1;

      if (error.code !== "23505") {
        failed += 1;
      }

      continue;
    }

    imported += 1;
    items.push({
      id,
      title,
      body: block.body,
      coverUrl: coverPublicUrl(
        process.env.NEXT_PUBLIC_SUPABASE_URL,
        coverPath,
      ),
    });
  }

  if (imported === 0 && failed > 0) {
    return { ok: false, error: "failed" };
  }

  revalidatePath("/recipes/new");
  revalidatePath("/recipes/pending");

  return {
    ok: true,
    imported,
    skipped,
    imagesSkipped,
    coversRecovered,
    truncated,
    items,
  };
}
