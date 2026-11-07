import { createReadStream } from "node:fs";
import { stat } from "node:fs/promises";
import { Readable } from "node:stream";
import { NextResponse, type NextRequest } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { classifySource } from "@/lib/ingestion/source";
import { resolveStreamSource } from "@/lib/ingestion/video-stream";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type ParsedRange = { start: number; end: number } | null | "invalid";

function parseRange(value: string | null, size: number): ParsedRange {
  if (!value) {
    return null;
  }

  const match = /^bytes=(\d*)-(\d*)$/.exec(value.trim());

  if (!match) {
    return "invalid";
  }

  const [, rawStart, rawEnd] = match;

  if (!rawStart && !rawEnd) {
    return "invalid";
  }

  let start: number;
  let end: number;

  if (!rawStart) {
    const suffix = Number(rawEnd);

    if (!Number.isFinite(suffix) || suffix <= 0) {
      return "invalid";
    }

    start = Math.max(0, size - suffix);
    end = size - 1;
  } else {
    start = Number(rawStart);
    end = rawEnd ? Number(rawEnd) : size - 1;

    if (!Number.isFinite(start) || !Number.isFinite(end)) {
      return "invalid";
    }

    end = Math.min(end, size - 1);
  }

  if (size <= 0 || start < 0 || start >= size || start > end) {
    return "invalid";
  }

  return { start, end };
}

function copyHeader(
  source: Headers,
  target: Headers,
  name: string,
): void {
  const value = source.get(name);

  if (value) {
    target.set(name, value);
  }
}

async function remoteResponse(
  source: { url: string; headers: Record<string, string>; contentType: string },
  range: string | null,
): Promise<Response> {
  try {
    const upstream = await fetch(source.url, {
      cache: "no-store",
      headers: {
        ...source.headers,
        ...(range ? { Range: range } : {}),
      },
    });
    const headers = new Headers();

    for (const name of [
      "content-type",
      "content-length",
      "content-range",
      "accept-ranges",
    ]) {
      copyHeader(upstream.headers, headers, name);
    }

    headers.set("Cache-Control", "private, max-age=600");

    if (upstream.status === 416) {
      return new Response(null, { status: 416, headers });
    }

    if (!upstream.ok || !upstream.body) {
      return new NextResponse("Video unavailable", { status: 502 });
    }

    return new Response(upstream.body, {
      status: upstream.status,
      headers,
    });
  } catch {
    return new NextResponse("Video unavailable", { status: 502 });
  }
}

async function fileResponse(
  source: { path: string; contentType: string },
  range: string | null,
): Promise<Response> {
  let size: number;

  try {
    const info = await stat(source.path);
    size = info.size;
  } catch {
    return new NextResponse("Video unavailable", { status: 502 });
  }

  if (size <= 0) {
    return new NextResponse("Video unavailable", { status: 502 });
  }

  const parsed = parseRange(range, size);

  if (parsed === "invalid") {
    return new NextResponse(null, {
      status: 416,
      headers: { "Content-Range": `bytes */${size}` },
    });
  }

  const start = parsed?.start ?? 0;
  const end = parsed?.end ?? size - 1;
  const headers = new Headers({
    "Accept-Ranges": "bytes",
    "Cache-Control": "private, max-age=600",
    "Content-Length": String(end - start + 1),
    "Content-Type": source.contentType,
  });

  if (parsed) {
    headers.set("Content-Range", `bytes ${start}-${end}/${size}`);
  }

  const stream = createReadStream(source.path, { start, end });

  return new Response(Readable.toWeb(stream) as ReadableStream<Uint8Array>, {
    status: parsed ? 206 : 200,
    headers,
  });
}

/**
 * Sirve el vídeo de una fuente social. Instagram se reenvía desde su CDN;
 * TikTok se sirve desde la caché temporal de `video-stream`. La sesión es
 * obligatoria para que la ruta no sea un proxy abierto de `yt-dlp`.
 */
export async function GET(request: NextRequest) {
  const user = await getCurrentUser();

  if (!user) {
    return new NextResponse("Unauthorized", { status: 401 });
  }

  const raw = request.nextUrl.searchParams.get("url") ?? "";
  const classification = classifySource(raw, "url");

  if (classification.kind !== "social") {
    return new NextResponse("Unsupported source", { status: 400 });
  }

  const source = await resolveStreamSource(
    classification.platform,
    classification.url,
  );

  if (!source) {
    return new NextResponse("Video unavailable", { status: 502 });
  }

  const range = request.headers.get("range");

  return source.kind === "remote"
    ? remoteResponse(source, range)
    : fileResponse(source, range);
}
