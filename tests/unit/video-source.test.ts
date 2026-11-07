import { describe, expect, it } from "vitest";
import { videoSourceFromUrl } from "@/lib/recipes/video-source";

describe("videoSourceFromUrl", () => {
  it("reconoce un vídeo horizontal de YouTube", () => {
    expect(
      videoSourceFromUrl("https://www.youtube.com/watch?v=dQw4w9WgXcQ"),
    ).toMatchObject({
      platform: "youtube",
      id: "dQw4w9WgXcQ",
      portrait: false,
    });
  });

  it("reconoce un Short de YouTube", () => {
    expect(
      videoSourceFromUrl("https://www.youtube.com/shorts/00RriFTC-no"),
    ).toMatchObject({
      platform: "youtube",
      id: "00RriFTC-no",
      portrait: true,
    });
  });

  it("reconoce un vídeo canónico de TikTok", () => {
    expect(
      videoSourceFromUrl("https://www.tiktok.com/@cocina/video/1234567890"),
    ).toEqual({
      platform: "tiktok",
      id: "1234567890",
      embedUrl: "https://www.tiktok.com/embed/v2/1234567890",
      externalUrl: "https://www.tiktok.com/@cocina/video/1234567890",
      portrait: true,
    });
  });

  it("reconoce un reel de Instagram con usuario delante", () => {
    expect(
      videoSourceFromUrl(
        "https://www.instagram.com/reposterito_busca_esposo/reel/Cx3fO5WoWo5/",
      ),
    ).toEqual({
      platform: "instagram",
      id: "Cx3fO5WoWo5",
      embedUrl: "https://www.instagram.com/reel/Cx3fO5WoWo5/embed/",
      externalUrl: "https://www.instagram.com/reel/Cx3fO5WoWo5/",
      portrait: true,
    });
  });

  it("mantiene el tipo p, reel o tv de Instagram", () => {
    expect(
      videoSourceFromUrl("https://www.instagram.com/p/abc123/"),
    ).toMatchObject({
      embedUrl: "https://www.instagram.com/p/abc123/embed/",
    });
  });

  it("no inventa un embed para enlaces cortos o URLs no reconocidas", () => {
    expect(videoSourceFromUrl("https://vm.tiktok.com/ZMabc123/")).toBeNull();
    expect(videoSourceFromUrl("https://example.com/video")).toBeNull();
    expect(videoSourceFromUrl("no es una url")).toBeNull();
  });
});
