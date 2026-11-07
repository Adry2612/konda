import { NextResponse, type NextRequest } from "next/server";
import { isValidEan } from "@/lib/pairings/schema";

const CACHE_HEADERS = {
  "Cache-Control": "public, max-age=86400, stale-while-revalidate=604800",
};

function notFound(): NextResponse {
  return new NextResponse(null, {
    status: 404,
    headers: { "Cache-Control": "public, max-age=3600" },
  });
}

/**
 * Proxy mínimo de la foto de botella. Solo acepta un EAN válido y solo
 * redirige a imágenes de Open Food Facts; nunca a una URL arbitraria.
 */
export async function GET(request: NextRequest): Promise<NextResponse> {
  const ean = request.nextUrl.searchParams.get("ean")?.trim() ?? "";

  if (!isValidEan(ean)) {
    return new NextResponse(null, { status: 400 });
  }

  try {
    const response = await fetch(
      `https://world.openfoodfacts.org/api/v2/product/${ean}.json?fields=image_front_url`,
      {
        headers: { "User-Agent": "KondaPairingCatalog/1.0" },
        signal: AbortSignal.timeout(8000),
        next: { revalidate: 86400 },
      },
    );

    if (!response.ok) {
      return notFound();
    }

    const payload = (await response.json()) as {
      status?: number;
      product?: { image_front_url?: unknown };
    };
    const image = payload.product?.image_front_url;

    if (payload.status === 0 || typeof image !== "string") {
      return notFound();
    }

    const url = new URL(image);

    if (
      url.protocol !== "https:" ||
      !(
        url.hostname === "images.openfoodfacts.org" ||
        url.hostname.endsWith(".openfoodfacts.org")
      )
    ) {
      return notFound();
    }

    return new NextResponse(null, {
      status: 302,
      headers: { ...CACHE_HEADERS, Location: url.toString() },
    });
  } catch {
    return notFound();
  }
}
