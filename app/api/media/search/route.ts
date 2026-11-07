import type { NextRequest } from "next/server";
import { handleMediaSearch } from "@/lib/media/search-request";

// La búsqueda hace como mucho dos consultas a Openverse.
export const maxDuration = 30;

export async function POST(request: NextRequest) {
  return handleMediaSearch(request);
}
