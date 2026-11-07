import { fireEvent, render, screen } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { describe, expect, it } from "vitest";
import es from "@/messages/es.json";
import { RecipeVideo } from "@/components/recipe/recipe-screen";
import { SourceVideo } from "@/components/recipe/source-video";
import type { VideoSource } from "@/lib/recipes/video-source";

const youTube: VideoSource = {
  platform: "youtube",
  id: "dQw4w9WgXcQ",
  embedUrl: "https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ",
  externalUrl: "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
  portrait: false,
};

const tikTok: VideoSource = {
  platform: "tiktok",
  id: "1234567890",
  embedUrl: "https://www.tiktok.com/embed/v2/1234567890",
  externalUrl: "https://www.tiktok.com/@cocina/video/1234567890",
  portrait: true,
};

const instagram: VideoSource = {
  platform: "instagram",
  id: "Cx3fO5WoWo5",
  embedUrl: "https://www.instagram.com/reel/Cx3fO5WoWo5/embed/",
  externalUrl: "https://www.instagram.com/reel/Cx3fO5WoWo5/",
  portrait: true,
};

function renderWithIntl(ui: React.ReactNode) {
  return render(
    <NextIntlClientProvider locale="es" messages={es}>
      {ui}
    </NextIntlClientProvider>,
  );
}

function videoElement(): HTMLVideoElement {
  return screen.getByLabelText("Vídeo de Ramen", {
    selector: "video",
  }) as HTMLVideoElement;
}

describe("SourceVideo", () => {
  it("inserta el reproductor sin cookies de YouTube con título accesible", () => {
    renderWithIntl(<SourceVideo source={youTube} title="Vídeo de Ramen" />);

    const frame = screen.getByTitle("Vídeo de Ramen");

    expect(frame.tagName).toBe("IFRAME");
    expect(frame).toHaveAttribute(
      "src",
      "https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ",
    );
    expect(frame).toHaveAttribute("loading", "lazy");
    expect(frame).toHaveAttribute("allowfullscreen");
  });

  it("respeta el formato vertical de un Short", () => {
    const { container } = renderWithIntl(
      <SourceVideo
        source={{ ...youTube, portrait: true }}
        title="Vídeo de Ramen"
      />,
    );

    expect(container.firstElementChild?.className).toContain("aspect-[9/16]");
  });

  it("usa el reproductor nativo de TikTok en vertical", () => {
    const { container } = renderWithIntl(
      <SourceVideo source={tikTok} title="Vídeo de Ramen" />,
    );
    const video = videoElement();

    expect(video.getAttribute("src")).toContain(
      "/api/media/stream?url=https%3A%2F%2Fwww.tiktok.com%2F%40cocina%2Fvideo%2F1234567890",
    );
    expect(container.firstElementChild?.className).toContain("aspect-[9/16]");
    expect(container.firstElementChild).toHaveAttribute(
      "data-platform",
      "tiktok",
    );
  });

  it("usa el reproductor nativo de Instagram con póster", () => {
    const { container } = renderWithIntl(
      <SourceVideo
        externalLabel="Abrir el vídeo original"
        poster="https://cdn.example.com/portada.jpg"
        source={instagram}
        title="Vídeo de Ramen"
      />,
    );
    const video = videoElement();

    expect(video.getAttribute("src")).toContain(
      "/api/media/stream?url=https%3A%2F%2Fwww.instagram.com%2Freel%2FCx3fO5WoWo5%2F",
    );
    expect(video).toHaveAttribute(
      "poster",
      "https://cdn.example.com/portada.jpg",
    );
    expect(container.firstElementChild?.className).toContain("aspect-[9/16]");
    expect(container.firstElementChild).toHaveAttribute(
      "data-platform",
      "instagram",
    );
    expect(container.firstElementChild).toHaveAttribute(
      "data-player-theme",
      "carmesi-negro",
    );
  });

  it("cae al enlace externo si el vídeo social no se puede cargar", () => {
    renderWithIntl(
      <SourceVideo
        externalLabel="Abrir el vídeo original"
        source={instagram}
        title="Vídeo de Ramen"
      />,
    );

    fireEvent.error(videoElement());

    expect(
      screen.getByText(/No se pudo reproducir el vídeo/),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Abrir el vídeo original" }),
    ).toHaveAttribute("href", "https://www.instagram.com/reel/Cx3fO5WoWo5/");
  });
});

describe("RecipeVideo", () => {
  it("pinta el reproductor social nativo", () => {
    renderWithIntl(
      <RecipeVideo
        externalLabel="Abrir el vídeo original"
        externalUrl={tikTok.externalUrl}
        source={tikTok}
        title="Vídeo de Ramen"
      />,
    );

    expect(videoElement()).toBeInTheDocument();
  });

  it("pasa la portada al reproductor de Instagram", () => {
    renderWithIntl(
      <RecipeVideo
        externalLabel="Abrir el vídeo original"
        externalUrl={instagram.externalUrl}
        poster="https://cdn.example.com/portada.jpg"
        source={instagram}
        title="Vídeo de Ramen"
      />,
    );

    expect(videoElement()).toHaveAttribute(
      "poster",
      "https://cdn.example.com/portada.jpg",
    );
  });

  it("cae al enlace externo sin reproductor roto", () => {
    renderWithIntl(
      <RecipeVideo
        externalLabel="Abrir el vídeo original"
        externalUrl="https://vm.tiktok.com/ZMabc123/"
        source={null}
        title="Vídeo de Ramen"
      />,
    );

    expect(
      screen.queryByLabelText("Vídeo de Ramen", { selector: "video" }),
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Abrir el vídeo original" }),
    ).toHaveAttribute("href", "https://vm.tiktok.com/ZMabc123/");
  });
});
