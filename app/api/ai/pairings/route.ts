import type { NextRequest } from "next/server";
import { handlePairingRequest } from "@/lib/pairings/handler";

export const maxDuration = 60;

export async function POST(request: NextRequest) {
  return handlePairingRequest(request);
}
