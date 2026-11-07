import { NextRequest } from "next/server";
import { describe, expect, it, vi } from "vitest";
import {
  fetchImageCandidate,
  parseOpenverseImage,
  searchRecipeImages,
} from "@/lib/media/search";
import { handleMediaSearch } from "@/lib/media/search-request";

function image(overrides: Record<string, unknown> = {}) {
  return {
    id: "0f3b8d0e-2f4a-4d61-9c1e-8a7b6c5d4e3f",
    title: "Tortilla de patatas",
    url: "https://images.example.com/tortilla.jpg",
    thumbnail: "https://images.example.com/tortilla-thumb.jpg",
    creator: "Ana Cocina",
    creator_url: "https://example.com/ana",
    license: "by-sa",
    license_url: "https://creativecommons.org/licenses/by-sa/4.0/",
    foreign_landing_url: "https://example.com/tortilla",
    width: 1200,
    height: 800,
    ...overrides,
  };
}

function openverse(results: unknown[], status = 200) {
  return vi.fn().mockResolvedValue(
    new Response(JSON.stringify({ results }), {
      status,
      headers: { "content-type": "application/json" },
    }),
  );
}

describe("parseOpenverseImage", () => {
  it("normaliza una imagen con licencia abierta y URL https", () => {
    expect(parseOpenverseImage(image())).toEqual({
      id: "0f3b8d0e-2f4a-4d61-9c1e-8a7b6c5d4e3f",
      title: "Tortilla de patatas",
      thumbnailUrl: "https://images.example.com/tortilla-thumb.jpg",
      imageUrl: "https://images.example.com/tortilla.jpg",
      author: "Ana Cocina",
      authorUrl: "https://example.com/ana",
      license: "by-sa",
      licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0/",
      sourceUrl: "https://example.com/tortilla",
      width: 1200,
      height: 800,
    });
  });

  it.each([
    ["licencia no abierta", { license: "by-nc" }],
    ["imagen http", { url: "http://images.example.com/tortilla.jpg" }],
    ["origen http", { foreign_landing_url: "http://example.com/tortilla" }],
    ["sin autor", { creator: "" }],
  ])("descarta una imagen con %s", (_label, overrides) => {
    expect(parseOpenverseImage(image(overrides))).toBeNull();
  });
});

describe("searchRecipeImages", () => {
  it("devuelve hasta seis resultados válidos", async () => {
    const fetchImpl = openverse(
      Array.from({ length: 8 }, (_, index) =>
        image({ id: `imagen-valida-${index}`, title: `Plato ${index}` }),
      ),
    );

    const candidates = await searchRecipeImages(
      { title: "Tortilla" },
      { fetchImpl },
    );

    expect(candidates).toHaveLength(6);
    expect(fetchImpl).toHaveBeenCalledOnce();
  });

  it("filtra las licencias no abiertas y las URL inseguras", async () => {
    const fetchImpl = openverse([
      image({ id: "valida-1" }),
      image({ id: "no-abierta", license: "by-nd" }),
      image({ id: "http", url: "http://images.example.com/a.jpg" }),
    ]);

    const candidates = await searchRecipeImages(
      { title: "Tortilla" },
      { fetchImpl },
    );

    expect(candidates.map((candidate) => candidate.id)).toEqual(["valida-1"]);
  });

  it("hace una segunda consulta con el ingrediente si hay menos de tres", async () => {
    const fetchImpl = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ results: [image({ id: "primera-1" })] })),
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            results: [
              image({ id: "segunda-1" }),
              image({ id: "primera-1" }),
            ],
          }),
        ),
      );

    const candidates = await searchRecipeImages(
      { title: "Tortilla", mainIngredient: "Patata" },
      { fetchImpl },
    );

    expect(fetchImpl).toHaveBeenCalledTimes(2);
    const secondUrl = String(fetchImpl.mock.calls[1][0]);
    expect(secondUrl).toContain("Tortilla+Patata");
    expect(candidates.map((candidate) => candidate.id)).toEqual([
      "primera-1",
      "segunda-1",
    ]);
  });

  it("no repite la consulta si ya hay tres resultados", async () => {
    const fetchImpl = openverse([
      image({ id: "uno" }),
      image({ id: "dos" }),
      image({ id: "tres" }),
    ]);

    await searchRecipeImages(
      { title: "Tortilla", mainIngredient: "Patata" },
      { fetchImpl },
    );

    expect(fetchImpl).toHaveBeenCalledOnce();
  });

  it("devuelve una lista vacía si no hay resultados", async () => {
    expect(
      await searchRecipeImages(
        { title: "Plato inexistente" },
        { fetchImpl: openverse([]) },
      ),
    ).toEqual([]);
  });

  it("devuelve una lista vacía si el servicio no responde", async () => {
    const fetchImpl = vi.fn().mockRejectedValue(new Error("sin red"));

    expect(
      await searchRecipeImages({ title: "Tortilla" }, { fetchImpl }),
    ).toEqual([]);
  });
});

describe("fetchImageCandidate", () => {
  it("recupera un candidato por su identificador", async () => {
    const fetchImpl = vi
      .fn()
      .mockResolvedValue(new Response(JSON.stringify(image())));

    const candidate = await fetchImageCandidate(
      "0f3b8d0e-2f4a-4d61-9c1e-8a7b6c5d4e3f",
      fetchImpl,
    );

    expect(candidate?.author).toBe("Ana Cocina");
    expect(String(fetchImpl.mock.calls[0][0])).toContain(
      "/v1/images/0f3b8d0e-2f4a-4d61-9c1e-8a7b6c5d4e3f/",
    );
  });

  it("rechaza identificadores con barras", async () => {
    const fetchImpl = vi.fn();

    expect(await fetchImageCandidate("../secreto", fetchImpl)).toBeNull();
    expect(fetchImpl).not.toHaveBeenCalled();
  });
});

function request(body: unknown): NextRequest {
  return new NextRequest("http://localhost/api/media/search", {
    method: "POST",
    body: JSON.stringify(body),
    headers: { "content-type": "application/json" },
  });
}

function deps(overrides: Partial<Parameters<typeof handleMediaSearch>[1]> = {}) {
  return {
    authenticate: async () => ({ id: "usuario-1" }),
    allow: () => true,
    search: async () => [parseOpenverseImage(image())!],
    ...overrides,
  };
}

describe("handleMediaSearch", () => {
  it("exige sesión", async () => {
    const response = await handleMediaSearch(
      request({ title: "Tortilla" }),
      deps({ authenticate: async () => null }),
    );

    expect(response.status).toBe(401);
  });

  it("aplica el límite por usuario", async () => {
    const response = await handleMediaSearch(
      request({ title: "Tortilla" }),
      deps({ allow: () => false }),
    );

    expect(response.status).toBe(429);
  });

  it("rechaza un cuerpo sin título", async () => {
    const response = await handleMediaSearch(
      request({ title: "" }),
      deps(),
    );

    expect(response.status).toBe(400);
  });

  it("devuelve las candidatas", async () => {
    const response = await handleMediaSearch(
      request({ title: "Tortilla", mainIngredient: "Patata" }),
      deps(),
    );
    const payload = (await response.json()) as {
      candidates: Array<{ author: string }>;
    };

    expect(response.status).toBe(200);
    expect(payload.candidates[0].author).toBe("Ana Cocina");
  });

  it("devuelve una lista vacía si la búsqueda falla", async () => {
    const response = await handleMediaSearch(
      request({ title: "Tortilla" }),
      deps({
        search: async () => {
          throw new Error("caído");
        },
      }),
    );
    const payload = (await response.json()) as { candidates: unknown[] };

    expect(response.status).toBe(200);
    expect(payload.candidates).toEqual([]);
  });
});
