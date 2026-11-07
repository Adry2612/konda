import { describe, expect, it } from "vitest";
import { classifySource } from "@/lib/ingestion/source";

describe("classifySource en modo URL", () => {
  it("acepta vídeos de YouTube en sus formatos habituales", () => {
    expect(classifySource("https://www.youtube.com/watch?v=abc123", "url")).toEqual({
      kind: "youtube",
      url: "https://www.youtube.com/watch?v=abc123",
    });
    expect(classifySource("https://youtu.be/abc123", "url").kind).toBe(
      "youtube",
    );
    expect(
      classifySource("https://www.youtube.com/shorts/abc123", "url").kind,
    ).toBe("youtube");
  });

  it("acepta TikTok e Instagram, incluidos enlaces cortos", () => {
    expect(
      classifySource("https://www.tiktok.com/@cocina/video/1", "url"),
    ).toEqual({
      kind: "social",
      platform: "tiktok",
      url: "https://www.tiktok.com/@cocina/video/1",
    });
    expect(
      classifySource("https://vm.tiktok.com/ZMabc123/", "url"),
    ).toEqual({
      kind: "social",
      platform: "tiktok",
      url: "https://vm.tiktok.com/ZMabc123/",
    });
    expect(
      classifySource(
        "https://www.instagram.com/reposterito_busca_esposo/reel/Cx3fO5WoWo5/",
        "url",
      ),
    ).toEqual({
      kind: "social",
      platform: "instagram",
      url: "https://www.instagram.com/reposterito_busca_esposo/reel/Cx3fO5WoWo5/",
    });
    expect(
      classifySource("https://www.instagram.com/p/abc123/", "url").kind,
    ).toBe("social");
  });

  it("rechaza una URL de Instagram que no es una publicación", () => {
    expect(
      classifySource("https://www.instagram.com/stories/abc/", "url"),
    ).toEqual({ kind: "invalid", reason: "unsupported_url" });
  });

  it("rechaza una URL de YouTube sin vídeo", () => {
    expect(classifySource("https://www.youtube.com/", "url")).toEqual({
      kind: "invalid",
      reason: "unsupported_url",
    });
  });

  it("rechaza dominios no admitidos", () => {
    expect(classifySource("https://example.com/receta", "url")).toEqual({
      kind: "invalid",
      reason: "unsupported_url",
    });
  });

  it("distingue texto sin URL de URL vacía", () => {
    expect(classifySource("una receta suelta", "url")).toEqual({
      kind: "invalid",
      reason: "not_url",
    });
    expect(classifySource("   ", "url")).toEqual({
      kind: "invalid",
      reason: "empty",
    });
  });
});

describe("classifySource en modo texto", () => {
  it("acepta textos con contenido suficiente", () => {
    expect(
      classifySource("Cocina los fideos y añade el caldo caliente.", "text"),
    ).toEqual({
      kind: "text",
      text: "Cocina los fideos y añade el caldo caliente.",
    });
  });

  it("rechaza textos demasiado cortos", () => {
    expect(classifySource("fideos", "text")).toEqual({
      kind: "invalid",
      reason: "too_short",
    });
  });
});
