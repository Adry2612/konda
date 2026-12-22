import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { consumeAiRequest } from "@/lib/ai/rate-limit";
import { AiProviderError, isAiProviderError } from "@/lib/ai/errors";
import { getProvider } from "@/lib/ai";
import {
  fetchYouTubeTranscript,
  YouTubeTranscriptError,
  type TranscriptChapter,
  type TranscriptSegment,
  type YouTubeTranscript,
} from "@/lib/ingestion/youtube-transcript";
import {
  fetchVideoIngestion,
  type VideoIngestion,
  type VideoIngestionDeps,
} from "@/lib/ingestion/video-transcript";
import { planExtractionUnits } from "@/lib/ingestion/chunks";
import { mergeRecipeFragments } from "@/lib/recipes/merge";
import { normalizeMiseEnPlace } from "@/lib/recipes/mise-en-place";
import { applySpanishNames } from "@/lib/recipes/spanish-names";
import { normalizeEquipment } from "@/lib/recipes/equipment";
import { isChefMode, type ChefModeId } from "@/lib/chef-modes/catalog";
import { validateStyledRecipe } from "@/lib/chef-modes/validate";
import type {
  RecipeDraft,
  RecipeFragment,
  StyledRecipe,
} from "@/lib/schemas/recipe";
import type { AiOperation, AiProvider, ExtractInput } from "@/lib/ai/types";

export type ExtractionStage =
  | "captions"
  | "description"
  | "transcribing"
  | "video"
  | "structuring"
  | "validating";

export type AiHandlerDeps = {
  authenticate: () => Promise<{ id: string } | null>;
  providerFor: (id: string) => AiProvider;
  allow: (key: string) => boolean;
  transcriptFor?: (url: string) => Promise<YouTubeTranscript | null>;
  socialFor?: (
    url: string,
    deps: VideoIngestionDeps,
  ) => Promise<VideoIngestion>;
};

const extractRequestSchema = z.object({
  input: z.discriminatedUnion("kind", [
    z.object({ kind: z.literal("youtube"), url: z.url() }),
    z.object({
      kind: z.literal("social"),
      platform: z.enum(["tiktok", "instagram"]),
      url: z.url(),
    }),
    z.object({
      kind: z.literal("text"),
      text: z.string().trim().min(20).max(160_000),
    }),
  ]),
});

const substitutionsRequestSchema = z.object({
  recipeTitle: z.string().trim().min(1).max(160),
  missing: z.array(z.string().trim().min(1).max(120)).min(1).max(20),
  available: z.array(z.string().trim().min(1).max(120)).max(60).default([]),
});

type HandlerErrorCode =
  | "unauthorized"
  | "rate_limited"
  | "missing_key"
  | "invalid_request"
  | "internal_error";

const STATUS_BY_CODE: Record<
  HandlerErrorCode | AiProviderError["code"],
  number
> = {
  unauthorized: 401,
  rate_limited: 429,
  missing_key: 400,
  invalid_request: 400,
  internal_error: 500,
  unsupported_provider: 400,
  invalid_key: 401,
  permission_denied: 403,
  youtube_unavailable: 422,
  youtube_rate_limited: 429,
  transcriber_missing: 503,
  video_unavailable: 422,
  social_login_required: 422,
  social_unavailable: 422,
  media_unavailable: 422,
  transcription_failed: 503,
  transcription_empty: 422,
  quota_exceeded: 429,
  provider_unavailable: 502,
  provider_rejected: 422,
  model_unavailable: 503,
  timeout: 504,
  invalid_result: 422,
};

export const AI_STATUS_BY_CODE = STATUS_BY_CODE;

export type AiRunResult =
  | { ok: true; body: Record<string, unknown> }
  | { ok: false; code: string; status: number };

type Prepared =
  | {
      ok: true;
      provider: AiProvider;
      apiKey: string;
      chefMode: ChefModeId | null;
    }
  | { ok: false; code: string; status: number };

export type StageProgress = { part?: number; total?: number };
export type StageHandler = (
  stage: ExtractionStage,
  progress?: StageProgress,
) => void;

export type ExtractionWarning = "partial" | "truncated";

export type ExtractionOutcome = {
  recipes: RecipeDraft[];
  warnings: ExtractionWarning[];
};

function json(body: unknown, status: number): NextResponse {
  return NextResponse.json(body, {
    status,
    headers: { "Cache-Control": "no-store" },
  });
}

function failure(code: string, status: number): NextResponse {
  return json({ error: code }, status);
}

function logFailure(
  code: string,
  providerId: string,
  operation: AiOperation,
  details: {
    httpStatus?: number;
    inputKind?: string;
    reason?: string;
    model?: string;
  } = {},
): void {
  // Nunca se registran cabeceras, cuerpo ni la clave.
  const status = details.httpStatus ? ` status=${details.httpStatus}` : "";
  const kind = details.inputKind ? ` input=${details.inputKind}` : "";
  const model = details.model ? ` model=${details.model}` : "";

  const reason =
    process.env.NODE_ENV !== "production" && details.reason
      ? ` reason="${details.reason.replaceAll('"', "'")}"`
      : "";

  console.error(
    `[ai] operación fallida code=${code} provider=${providerId} operation=${operation}${status}${kind}${model}${reason}`,
  );
}

const defaultDeps: AiHandlerDeps = {
  authenticate: async () => {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    return user ? { id: user.id } : null;
  },
  providerFor: getProvider,
  allow: (key) => consumeAiRequest(key),
};

function parseBody<T>(
  schema: z.ZodType<T>,
  raw: unknown,
): { ok: true; data: T } | { ok: false } {
  const parsed = schema.safeParse(raw);

  if (!parsed.success) {
    return { ok: false };
  }

  return { ok: true, data: parsed.data };
}

async function prepare(
  request: NextRequest,
  operation: AiOperation,
  deps: AiHandlerDeps,
): Promise<Prepared> {
  try {
    const user = await deps.authenticate();

    if (!user) {
      return { ok: false, code: "unauthorized", status: 401 };
    }

    if (!deps.allow(`${user.id}:${operation}`)) {
      return { ok: false, code: "rate_limited", status: 429 };
    }

    const apiKey = request.headers.get("x-ai-key")?.trim();
    const providerId =
      request.headers.get("x-ai-provider")?.trim() || "gemini";

    if (!apiKey) {
      return { ok: false, code: "missing_key", status: 400 };
    }

    const provider = deps.providerFor(providerId);
    const requestedMode = request.headers.get("x-chef-mode")?.trim();
    const chefMode = isChefMode(requestedMode) ? requestedMode : null;

    return { ok: true, provider, apiKey, chefMode };
  } catch (error) {
    if (isAiProviderError(error)) {
      logFailure(error.code, error.providerId, operation, {
        httpStatus: error.httpStatus,
        reason: error.reason,
        model: error.model,
      });

      return {
        ok: false,
        code: error.code,
        status: STATUS_BY_CODE[error.code],
      };
    }

    logFailure("internal_error", "desconocido", operation);

    return { ok: false, code: "internal_error", status: 500 };
  }
}

function transcriptFailure(
  error: YouTubeTranscriptError,
  providerId: string,
): AiProviderError {
  const options = { cause: error, reason: error.code };

  switch (error.code) {
    case "tool_missing":
      return new AiProviderError(
        "transcriber_missing",
        providerId,
        "herramienta_ausente",
        options,
      );
    case "rate_limited":
      return new AiProviderError(
        "youtube_rate_limited",
        providerId,
        "limite_de_peticiones",
        options,
      );
    case "video_unavailable":
      return new AiProviderError(
        "video_unavailable",
        providerId,
        "video_no_disponible",
        options,
      );
    case "login_required":
      return new AiProviderError(
        "social_login_required",
        providerId,
        "login_requerido",
        options,
      );
    case "media_unavailable":
      return new AiProviderError(
        "media_unavailable",
        providerId,
        "media_no_disponible",
        options,
      );
    case "transcription_failed":
      return new AiProviderError(
        "transcription_failed",
        providerId,
        "transcripcion_fallida",
        options,
      );
    case "transcription_empty":
      return new AiProviderError(
        "transcription_empty",
        providerId,
        "transcripcion_vacia",
        options,
      );
    default:
      return new AiProviderError(
        "youtube_unavailable",
        providerId,
        "transcripcion_fallida",
        options,
      );
  }
}

function withYoutubeOrigin(draft: RecipeDraft, url: string): RecipeDraft {
  return { ...draft, sourceKind: "youtube", sourceUrl: url };
}

function withSourceOrigin(
  draft: RecipeDraft,
  source: { sourceUrl: string; sourceKind: "tiktok" | "instagram" },
  thumbnailUrl: string | null,
): RecipeDraft & { sourceThumbnailUrl: string | null } {
  return {
    ...draft,
    sourceKind: source.sourceKind,
    sourceUrl: source.sourceUrl,
    sourceThumbnailUrl: thumbnailUrl,
  };
}

/** Un fallo de una parte no debe tirar las recetas que sí se extrajeron. */
function isRecoverableUnitFailure(error: unknown): boolean {
  return (
    isAiProviderError(error) &&
    (error.code === "timeout" ||
      error.code === "invalid_result" ||
      error.code === "provider_unavailable")
  );
}

async function extractFromTextUnits(
  text: string,
  chapters: TranscriptChapter[] | undefined,
  segments: TranscriptSegment[] | undefined,
  provider: AiProvider,
  apiKey: string,
  onStage: StageHandler | undefined,
  source: { sourceUrl: string | null; sourceKind: RecipeDraft["sourceKind"] },
): Promise<ExtractionOutcome> {
  const plan = planExtractionUnits({ text, chapters, segments });
  const warnings: ExtractionWarning[] = plan.truncated ? ["truncated"] : [];

  if (plan.units.length === 0) {
    throw new AiProviderError("invalid_result", provider.id, "fuente_vacia");
  }

  if (plan.units.length === 1 && !plan.truncated) {
    onStage?.("structuring");

    const recipes = await provider.extractRecipes(
      { kind: "text", text: plan.units[0].text },
      apiKey,
    );

    onStage?.("validating");

    return { recipes, warnings };
  }

  const fragments: RecipeFragment[] = [];
  let failures = 0;
  let lastError: AiProviderError | null = null;

  for (const unit of plan.units) {
    onStage?.("structuring", {
      part: unit.index + 1,
      total: plan.units.length,
    });

    try {
      const part = await provider.extractRecipeFragments(
        { kind: "text", text: unit.text },
        apiKey,
      );

      fragments.push(...part);
    } catch (error) {
      if (!isRecoverableUnitFailure(error)) {
        throw error;
      }

      failures += 1;
      lastError = error as AiProviderError;
    }
  }

  if (failures > 0) {
    warnings.push("partial");
  }

  const recipes = mergeRecipeFragments(fragments, source);

  if (recipes.length === 0) {
    throw (
      lastError ??
      new AiProviderError("invalid_result", provider.id, "sin_receta")
    );
  }

  onStage?.("validating");

  return { recipes, warnings };
}

async function extractFromSocial(
  input: Extract<ExtractInput, { kind: "social" }>,
  provider: AiProvider,
  apiKey: string,
  deps: AiHandlerDeps,
  onStage?: StageHandler,
): Promise<ExtractionOutcome> {
  const socialFor = deps.socialFor ?? fetchVideoIngestion;

  onStage?.("captions");

  let ingestion: VideoIngestion;

  try {
    ingestion = await socialFor(input.url, {
      transcribe: (media) => provider.transcribeMedia(media, apiKey),
      onTranscribing: () => onStage?.("transcribing"),
    });
  } catch (error) {
    if (error instanceof YouTubeTranscriptError) {
      throw transcriptFailure(error, provider.id);
    }

    throw error;
  }

  if (!ingestion.transcript?.text) {
    throw new AiProviderError(
      "transcription_failed",
      provider.id,
      "sin_transcripcion",
    );
  }

  if (ingestion.transcript.source === "description") {
    onStage?.("description");
  }

  const source = {
    sourceUrl: ingestion.canonicalUrl,
    sourceKind: input.platform,
  } as const;

  const outcome = await extractFromTextUnits(
    ingestion.transcript.text,
    ingestion.transcript.chapters,
    ingestion.transcript.segments,
    provider,
    apiKey,
    onStage,
    source,
  );

  return {
    ...outcome,
    recipes: outcome.recipes.map((draft) =>
      withSourceOrigin(draft, source, ingestion.thumbnailUrl),
    ),
  };
}

/**
 * Cadena de fuentes para YouTube: transcripción completa por unidades,
 * después descripción y, solo si no hay texto aprovechable, el vídeo directo.
 */
async function extractFromYouTube(
  url: string,
  provider: AiProvider,
  apiKey: string,
  deps: AiHandlerDeps,
  onStage?: StageHandler,
): Promise<ExtractionOutcome> {
  const transcriptFor = deps.transcriptFor ?? fetchYouTubeTranscript;

  onStage?.("captions");

  let transcript: YouTubeTranscript | null = null;

  try {
    transcript = await transcriptFor(url);
  } catch (error) {
    if (error instanceof YouTubeTranscriptError) {
      throw transcriptFailure(error, provider.id);
    }

    throw error;
  }

  let textAttempted = false;

  if (transcript?.text) {
    textAttempted = true;

    if (transcript.source === "description") {
      onStage?.("description");
    }

    try {
      const outcome = await extractFromTextUnits(
        transcript.text,
        transcript.chapters,
        transcript.segments,
        provider,
        apiKey,
        onStage,
        { sourceUrl: url, sourceKind: "youtube" },
      );

      return {
        ...outcome,
        recipes: outcome.recipes.map((draft) => withYoutubeOrigin(draft, url)),
      };
    } catch (error) {
      if (!(isAiProviderError(error) && error.code === "invalid_result")) {
        throw error;
      }
    }
  }

  onStage?.("video");

  try {
    const recipes = await provider.extractRecipes(
      { kind: "youtube", url },
      apiKey,
    );

    onStage?.("validating");

    return {
      recipes: recipes.map((draft) => withYoutubeOrigin(draft, url)),
      warnings: [],
    };
  } catch (error) {
    if (
      isAiProviderError(error) &&
      (error.code === "permission_denied" ||
        error.code === "provider_rejected")
    ) {
      throw textAttempted
        ? new AiProviderError("invalid_result", provider.id, "sin_receta", {
            cause: error,
            reason: "texto_sin_receta",
          })
        : new AiProviderError("youtube_unavailable", provider.id, "sin_vias", {
            cause: error,
            reason: "sin_fuente_utilizable",
          });
    }

    throw error;
  }
}

async function extractFromVideo(
  input: Extract<ExtractInput, { kind: "youtube" | "social" }>,
  provider: AiProvider,
  apiKey: string,
  deps: AiHandlerDeps,
  onStage?: StageHandler,
): Promise<ExtractionOutcome> {
  return input.kind === "social"
    ? extractFromSocial(input, provider, apiKey, deps, onStage)
    : extractFromYouTube(input.url, provider, apiKey, deps, onStage);
}

async function extractRecipe(
  input: ExtractInput,
  provider: AiProvider,
  apiKey: string,
  deps: AiHandlerDeps,
  onStage?: StageHandler,
): Promise<ExtractionOutcome> {
  const outcome =
    input.kind === "text"
      ? await extractFromTextUnits(
          input.text,
          undefined,
          undefined,
          provider,
          apiKey,
          onStage,
          { sourceUrl: null, sourceKind: "text" },
        )
      : await extractFromVideo(input, provider, apiKey, deps, onStage);

  // El glosario se aplica una sola vez, al final, para cubrir la extracción
  // directa, la de texto y la fusión de fragmentos de vídeos largos.
  return {
    ...outcome,
    recipes: outcome.recipes.map((draft) => {
      const withMise = normalizeMiseEnPlace(draft);
      const ingredients = applySpanishNames(withMise.ingredients);

      return {
        ...withMise,
        ingredients,
        equipment: normalizeEquipment(
          withMise.equipment,
          ingredients.map((ingredient) => ingredient.name),
        ),
      };
    }),
  };
}

async function narrateDraft(
  draft: RecipeDraft,
  mode: ChefModeId,
  provider: AiProvider,
  apiKey: string,
): Promise<RecipeDraft & { styled: StyledRecipe | null }> {
  try {
    const raw = await provider.narrateRecipe({ recipe: draft, mode }, apiKey);
    const styled = validateStyledRecipe(raw, draft.steps, mode);

    return { ...draft, styled };
  } catch (error) {
    // La narración es un extra: cualquier fallo deja la receta intacta.
    // Se registra el motivo para poder distinguir un timeout de un esquema
    // inválido sin exponer la clave ni el contenido de la receta.
    console.error(
      `[ai] narración descartada motivo=${
        isAiProviderError(error) ? error.code : "desconocido"
      }`,
    );

    return { ...draft, styled: null };
  }
}

async function runOperation(
  operation: AiOperation,
  prepared: Extract<Prepared, { ok: true }>,
  rawBody: unknown,
  deps: AiHandlerDeps,
  onStage?: StageHandler,
): Promise<AiRunResult> {
  const { provider, apiKey, chefMode } = prepared;
  let inputKind: string | undefined;

  try {
    if (operation === "validate") {
      await provider.validateKey(apiKey);

      return { ok: true, body: { ok: true, provider: provider.id } };
    }

    if (operation === "extract") {
      const body = parseBody(extractRequestSchema, rawBody);

      if (!body.ok) {
        return { ok: false, code: "invalid_request", status: 400 };
      }

      inputKind = body.data.input.kind;

      const outcome = await extractRecipe(
        body.data.input,
        provider,
        apiKey,
        deps,
        onStage,
      );

      const recipes = chefMode
        ? await (async () => {
            const narrated: Array<
              RecipeDraft & { styled: StyledRecipe | null }
            > = [];

            for (const draft of outcome.recipes) {
              narrated.push(
                await narrateDraft(draft, chefMode, provider, apiKey),
              );
            }

            return narrated;
          })()
        : outcome.recipes;

      return {
        ok: true,
        body: { recipes, warnings: outcome.warnings },
      };
    }

    const body = parseBody(substitutionsRequestSchema, rawBody);

    if (!body.ok) {
      return { ok: false, code: "invalid_request", status: 400 };
    }

    const suggestions = await provider.suggestSubstitutions(
      body.data,
      apiKey,
    );

    return { ok: true, body: { suggestions } };
  } catch (error) {
    if (isAiProviderError(error)) {
      logFailure(error.code, error.providerId, operation, {
        httpStatus: error.httpStatus,
        inputKind,
        reason: error.reason,
        model: error.model,
      });

      return {
        ok: false,
        code: error.code,
        status: STATUS_BY_CODE[error.code],
      };
    }

    logFailure("internal_error", provider.id, operation, { inputKind });

    return { ok: false, code: "internal_error", status: 500 };
  }
}

export async function runAiRequest(
  request: NextRequest,
  operation: AiOperation,
  deps: AiHandlerDeps = defaultDeps,
  onStage?: StageHandler,
): Promise<AiRunResult> {
  const prepared = await prepare(request, operation, deps);

  if (!prepared.ok) {
    return prepared;
  }

  const rawBody =
    operation === "validate"
      ? null
      : await request.json().catch(() => null);

  return runOperation(operation, prepared, rawBody, deps, onStage);
}

export async function handleAiRequest(
  request: NextRequest,
  operation: AiOperation,
  deps: AiHandlerDeps = defaultDeps,
): Promise<NextResponse> {
  const result = await runAiRequest(request, operation, deps);

  return result.ok
    ? json(result.body, 200)
    : failure(result.code, result.status);
}

const STREAM_HEADERS = {
  "Content-Type": "text/event-stream; charset=utf-8",
  "Cache-Control": "no-store",
  Connection: "keep-alive",
} as const;

/**
 * Modo por eventos para la extracción: emite cada etapa real y termina con
 * `result` o `error`. Los fallos previos a la extracción (sesión, clave,
 * cuerpo) siguen devolviendo JSON con su estado.
 */
export async function handleAiStream(
  request: NextRequest,
  operation: AiOperation = "extract",
  deps: AiHandlerDeps = defaultDeps,
): Promise<Response> {
  const prepared = await prepare(request, operation, deps);

  if (!prepared.ok) {
    return failure(prepared.code, prepared.status);
  }

  const rawBody = await request.json().catch(() => null);
  const encoder = new TextEncoder();

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const send = (event: string, data: unknown) => {
        controller.enqueue(
          encoder.encode(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`),
        );
      };

      try {
        const result = await runOperation(
          operation,
          prepared,
          rawBody,
          deps,
          (stage, progress) => send("stage", { id: stage, ...progress }),
        );

        if (result.ok) {
          send("result", result.body);
        } else {
          send("error", { error: result.code });
        }
      } finally {
        try {
          controller.close();
        } catch {
          // El cliente cerró la conexión; no hay nada que enviar.
        }
      }
    },
  });

  return new NextResponse(stream, { status: 200, headers: STREAM_HEADERS });
}
