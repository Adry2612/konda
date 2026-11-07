import { beforeEach, describe, expect, it, vi } from "vitest";
import { YouTubeTranscriptError } from "@/lib/ingestion/youtube-transcript";

const mocks = vi.hoisted(() => ({
  downloadMediaForTranscription: vi.fn(),
}));

vi.mock("@/lib/ingestion/media-download", () => ({
  downloadMediaForTranscription: mocks.downloadMediaForTranscription,
}));

const { fetchVideoIngestion } = await import(
  "@/lib/ingestion/video-transcript"
);

function metadata(overrides: Record<string, unknown> = {}) {
  return JSON.stringify({
    id: "Cx3fO5WoWo5",
    title: "Tarta de cereales",
    webpage_url:
      "https://www.instagram.com/reposterito_busca_esposo/reel/Cx3fO5WoWo5/",
    thumbnail:
      "https://instagram.fvlc1-2.fna.fbcdn.net/v/t51/thumbnail.jpg",
    description:
      "Tarta de cereales con ingredientes y pasos. ".repeat(4),
    subtitles: {},
    automatic_captions: {},
    formats: [],
    ...overrides,
  });
}

function run(value: string) {
  return vi.fn().mockResolvedValue(value);
}

describe("fetchVideoIngestion", () => {
  beforeEach(() => {
    mocks.downloadMediaForTranscription.mockReset();
  });

  it("usa la descripción y devuelve URL canónica y miniatura", async () => {
    const ingestion = await fetchVideoIngestion(
      "https://vm.tiktok.com/ZMabc123/",
      { run: run(metadata()) },
    );

    expect(ingestion.canonicalUrl).toContain("instagram.com");
    expect(ingestion.thumbnailUrl).toBe(
      "https://instagram.fvlc1-2.fna.fbcdn.net/v/t51/thumbnail.jpg",
    );
    expect(ingestion.transcript).toMatchObject({
      source: "description",
    });
    expect(ingestion.transcript?.text.length).toBeGreaterThan(40);
    expect(mocks.downloadMediaForTranscription).not.toHaveBeenCalled();
  });

  it("transcribe el audio cuando la descripción solo tiene hashtags", async () => {
    mocks.downloadMediaForTranscription.mockResolvedValue({
      data: new Uint8Array(8),
      mimeType: "audio/mp4",
      extension: "m4a",
    });
    const transcribe = vi
      .fn()
      .mockResolvedValue("Transcripción del audio con 300 g de cereales.");
    const onTranscribing = vi.fn();

    const ingestion = await fetchVideoIngestion(
      "https://www.tiktok.com/@geoffreyzakarian/video/7463489217960643882",
      {
        run: run(
          metadata({
            description:
              "#RecipeInspo #viral #recipesoftiktok #cooking #cookingtiktok",
          }),
        ),
        transcribe,
        onTranscribing,
      },
    );

    expect(onTranscribing).toHaveBeenCalledOnce();
    expect(mocks.downloadMediaForTranscription).toHaveBeenCalledOnce();
    expect(ingestion.transcript).toMatchObject({
      source: "audio",
      text: "Transcripción del audio con 300 g de cereales.",
    });
  });

  it("usa la descripción cuando la receta va acompañada de hashtags", async () => {
    const description =
      "Tarta de cereales con ingredientes y pasos. ".repeat(2) +
      "#receta #postre";

    const ingestion = await fetchVideoIngestion(
      "https://www.instagram.com/reel/Cx3fO5WoWo5/",
      { run: run(metadata({ description })) },
    );

    expect(ingestion.transcript).toMatchObject({
      source: "description",
      text: description,
    });
    expect(mocks.downloadMediaForTranscription).not.toHaveBeenCalled();
  });

  it("ignora una descripción de solo enlaces y menciones", async () => {
    mocks.downloadMediaForTranscription.mockResolvedValue({
      data: new Uint8Array(8),
      mimeType: "audio/mp4",
      extension: "m4a",
    });
    const transcribe = vi
      .fn()
      .mockResolvedValue("Transcripción del audio con 300 g de cereales.");

    const ingestion = await fetchVideoIngestion(
      "https://www.tiktok.com/@cocina/video/123",
      {
        run: run(
          metadata({
            description:
              "https://example.com/receta @cocina @chef #receta #postre",
          }),
        ),
        transcribe,
      },
    );

    expect(mocks.downloadMediaForTranscription).toHaveBeenCalledOnce();
    expect(ingestion.transcript).toMatchObject({ source: "audio" });
  });

  it("transcribe el audio cuando no hay texto", async () => {
    mocks.downloadMediaForTranscription.mockResolvedValue({
      data: new Uint8Array(8),
      mimeType: "audio/mp4",
      extension: "m4a",
    });
    const transcribe = vi
      .fn()
      .mockResolvedValue("Transcripción del audio con 300 g de cereales.");
    const onTranscribing = vi.fn();

    const ingestion = await fetchVideoIngestion(
      "https://www.tiktok.com/@cocina/video/123",
      {
        run: run(
          metadata({
            description: "",
            thumbnail: null,
          }),
        ),
        transcribe,
        onTranscribing,
      },
    );

    expect(onTranscribing).toHaveBeenCalledOnce();
    expect(mocks.downloadMediaForTranscription).toHaveBeenCalledOnce();
    expect(transcribe).toHaveBeenCalledWith(
      expect.objectContaining({ mimeType: "audio/mp4" }),
    );
    expect(ingestion.transcript).toMatchObject({
      source: "audio",
      text: "Transcripción del audio con 300 g de cereales.",
    });
  });

  it("no transcribe si no se inyecta la función", async () => {
    const ingestion = await fetchVideoIngestion(
      "https://www.tiktok.com/@cocina/video/123",
      { run: run(metadata({ description: "" })) },
    );

    expect(ingestion.transcript).toBeNull();
    expect(mocks.downloadMediaForTranscription).not.toHaveBeenCalled();
  });

  it("propaga el error de login de la plataforma", async () => {
    const error = new YouTubeTranscriptError("login_required");

    await expect(
      fetchVideoIngestion("https://www.instagram.com/reel/abc/", {
        run: vi.fn().mockRejectedValue(error),
      }),
    ).rejects.toMatchObject({ code: "login_required" });
  });

  it("falla si la transcripción de audio queda vacía", async () => {
    mocks.downloadMediaForTranscription.mockResolvedValue({
      data: new Uint8Array(8),
      mimeType: "audio/mp4",
      extension: "m4a",
    });

    await expect(
      fetchVideoIngestion("https://www.tiktok.com/@cocina/video/123", {
        run: run(metadata({ description: "" })),
        transcribe: vi.fn().mockResolvedValue("   "),
      }),
    ).rejects.toMatchObject({ code: "transcription_empty" });
  });
});
