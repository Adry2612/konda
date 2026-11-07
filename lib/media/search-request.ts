import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { consumeAiRequest } from "@/lib/ai/rate-limit";
import { createClient } from "@/lib/supabase/server";
import {
  searchRecipeImages,
  type ImageCandidate,
} from "@/lib/media/search";

export type MediaSearchDeps = {
  authenticate: () => Promise<{ id: string } | null>;
  allow: (key: string) => boolean;
  search: (input: {
    title: string;
    mainIngredient: string | null;
  }) => Promise<ImageCandidate[]>;
};

const searchRequestSchema = z.object({
  title: z.string().trim().min(1).max(160),
  mainIngredient: z.string().trim().min(1).max(60).nullish(),
});

const defaultDeps: MediaSearchDeps = {
  authenticate: async () => {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    return user ? { id: user.id } : null;
  },
  allow: (key) => consumeAiRequest(key),
  search: (input) => searchRecipeImages(input),
};

function json(body: unknown, status: number): NextResponse {
  return NextResponse.json(body, {
    status,
    headers: { "Cache-Control": "no-store" },
  });
}

/**
 * Búsqueda de imágenes para la revisión de recetas de texto. Exige sesión,
 * comparte el límite por usuario de las rutas de IA y nunca falla por un
 * problema del banco de imágenes: en ese caso devuelve una lista vacía.
 */
export async function handleMediaSearch(
  request: NextRequest,
  deps: MediaSearchDeps = defaultDeps,
): Promise<NextResponse> {
  const user = await deps.authenticate();

  if (!user) {
    return json({ error: "unauthorized" }, 401);
  }

  if (!deps.allow(`${user.id}:media`)) {
    return json({ error: "rate_limited" }, 429);
  }

  const parsed = searchRequestSchema.safeParse(
    await request.json().catch(() => null),
  );

  if (!parsed.success) {
    return json({ error: "invalid_request" }, 400);
  }

  let candidates: ImageCandidate[] = [];

  try {
    candidates = await deps.search({
      title: parsed.data.title,
      mainIngredient: parsed.data.mainIngredient ?? null,
    });
  } catch {
    // El banco de imágenes no puede bloquear el guardado de la receta.
    candidates = [];
  }

  return json({ candidates }, 200);
}
