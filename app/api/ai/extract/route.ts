import type { NextRequest } from "next/server";
import { handleAiRequest, handleAiStream } from "@/lib/ai/handler";

// Un vídeo largo se procesa por partes; el peor caso son 12 unidades de 25 s.
// 300 s coincide con el máximo permitido por el plan Hobby de Vercel.
export const maxDuration = 300;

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
