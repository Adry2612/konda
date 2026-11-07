import type { NextRequest } from "next/server";
import { handleAiRequest } from "@/lib/ai/handler";

export async function POST(request: NextRequest) {
  return handleAiRequest(request, "substitutions");
}
