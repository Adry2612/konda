import { NextRequest } from "next/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { GET } from "@/app/api/pairings/bottle-image/route";

function request(ean: string): NextRequest {
  return new NextRequest(
    `http://localhost/api/pairings/bottle-image?ean=${encodeURIComponent(ean)}`,
  );
}

describe("GET /api/pairings/bottle-image", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("rechaza un EAN inválido", async () => {
    const response = await GET(request("no-es-un-ean"));

    expect(response.status).toBe(400);
  });

  it("redirige a la foto de Open Food Facts", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          status: 1,
          product: {
            image_front_url:
              "https://images.openfoodfacts.org/images/products/841/026/127/1101/front_es.21.400.jpg",
          },
        }),
      }),
    );

    const response = await GET(request("8410261271101"));

    expect(response.status).toBe(302);
    expect(response.headers.get("location")).toContain(
      "images.openfoodfacts.org",
    );
    expect(response.headers.get("cache-control")).toContain("max-age=86400");
  });

  it("devuelve 404 si la botella no tiene foto", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({ status: 1, product: {} }),
      }),
    );

    const response = await GET(request("8410261271101"));

    expect(response.status).toBe(404);
  });

  it("no redirige a una URL arbitraria", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          status: 1,
          product: { image_front_url: "https://evil.example.com/foto.jpg" },
        }),
      }),
    );

    const response = await GET(request("8410261271101"));

    expect(response.status).toBe(404);
  });

  it("devuelve 404 si Open Food Facts falla", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("timeout")));

    const response = await GET(request("8410261271101"));

    expect(response.status).toBe(404);
  });

  it("devuelve 404 si el producto no existe", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({ status: 0 }),
      }),
    );

    const response = await GET(request("8410261271101"));

    expect(response.status).toBe(404);
  });
});
