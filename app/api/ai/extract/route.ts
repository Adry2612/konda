import type { NextRequest } from "next/server";
import { handleAiRequest, handleAiStream } from "@/lib/ai/handler";

// Un vídeo largo se procesa por partes; el peor caso son 12 unidades de 25 s.
export const maxDuration = 600;

function wantsEventStream(request: NextRequest): boolean {
  return (request.headers.get("accept") ?? "").includes(
    "text/event-stream",
  );
}

export async function POST(request: NextRequest) {
  if (wantsEventStream(request)) {
    return handleAiStream(request, "extract");
  }

  return handleAiRequest(request, "extract");
}
