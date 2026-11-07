import { fireEvent, render, screen } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { beforeEach, describe, expect, it, vi } from "vitest";
import es from "@/messages/es.json";
import { SocialVideoPlayer } from "@/components/recipe/social-video-player";

function renderPlayer(
  overrides: Partial<React.ComponentProps<typeof SocialVideoPlayer>> = {},
) {
  return render(
    <NextIntlClientProvider locale="es" messages={es}>
      <SocialVideoPlayer
        externalLabel="Abrir el vídeo original"
        externalUrl="https://www.instagram.com/reel/Cx3fO5WoWo5/"
        poster="https://cdn.example.com/portada.jpg"
        src="/api/media/stream?url=instagram"
        title="Vídeo de Ramen"
        {...overrides}
      />
    </NextIntlClientProvider>,
  );
}

function videoElement(): HTMLVideoElement {
  return screen.getByLabelText("Vídeo de Ramen", {
    selector: "video",
  }) as HTMLVideoElement;
}

function setMedia(video: HTMLVideoElement, duration = 30, currentTime = 0) {
  Object.defineProperty(video, "duration", {
    configurable: true,
    value: duration,
  });
  Object.defineProperty(video, "currentTime", {
    configurable: true,
    value: currentTime,
    writable: true,
  });
}

describe("SocialVideoPlayer", () => {
  beforeEach(() => {
    vi.spyOn(HTMLMediaElement.prototype, "play").mockImplementation(
      function play(this: HTMLMediaElement) {
        Object.defineProperty(this, "paused", {
          configurable: true,
          get: () => false,
        });
        this.dispatchEvent(new Event("play"));
        return Promise.resolve();
      },
    );
    vi.spyOn(HTMLMediaElement.prototype, "pause").mockImplementation(
      function pause(this: HTMLMediaElement) {
        Object.defineProperty(this, "paused", {
          configurable: true,
          get: () => true,
        });
        this.dispatchEvent(new Event("pause"));
      },
    );
    Object.defineProperty(HTMLElement.prototype, "requestFullscreen", {
      configurable: true,
      value: vi.fn().mockResolvedValue(undefined),
    });
    Object.defineProperty(document, "exitFullscreen", {
      configurable: true,
      value: vi.fn().mockResolvedValue(undefined),
    });
  });

  it("muestra el póster y los controles propios", () => {
    renderPlayer();

    const video = videoElement();

    expect(video.tagName).toBe("VIDEO");
    expect(video).toHaveAttribute("src", "/api/media/stream?url=instagram");
    expect(video).toHaveAttribute(
      "poster",
      "https://cdn.example.com/portada.jpg",
    );
    expect(video).not.toHaveAttribute("controls");
    expect(video).toHaveAttribute("playsinline");
    expect(
      screen.getByLabelText("Progreso del vídeo"),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Silenciar" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Pantalla completa" }),
    ).toBeInTheDocument();
  });

  it("reproduce y pausa con los controles", () => {
    renderPlayer();
    const video = videoElement();
    setMedia(video);
    fireEvent.loadedMetadata(video);

    const playButtons = screen.getAllByRole("button", { name: "Reproducir" });

    fireEvent.click(playButtons[0]);

    expect(HTMLMediaElement.prototype.play).toHaveBeenCalled();
    expect(
      screen.getByRole("button", { name: "Pausar" }),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Pausar" }));

    expect(HTMLMediaElement.prototype.pause).toHaveBeenCalled();
    expect(
      screen.getAllByRole("button", { name: "Reproducir" }).length,
    ).toBeGreaterThan(0);
  });

  it("permite avanzar con la barra de progreso", () => {
    renderPlayer();
    const video = videoElement();
    setMedia(video, 30, 0);
    fireEvent.loadedMetadata(video);

    fireEvent.change(screen.getByLabelText("Progreso del vídeo"), {
      target: { value: "12" },
    });

    expect(video.currentTime).toBe(12);
  });

  it("silencia y vuelve a activar el sonido", () => {
    renderPlayer();
    const video = videoElement();

    fireEvent.click(screen.getByRole("button", { name: "Silenciar" }));

    expect(video.muted).toBe(true);
    expect(
      screen.getByRole("button", { name: "Activar sonido" }),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Activar sonido" }));

    expect(video.muted).toBe(false);
  });

  it("responde al teclado", () => {
    renderPlayer();
    const video = videoElement();
    setMedia(video, 30, 0);
    fireEvent.loadedMetadata(video);

    const player = screen.getByRole("group", { name: "Vídeo de Ramen" });

    fireEvent.keyDown(player, { key: " " });
    expect(HTMLMediaElement.prototype.play).toHaveBeenCalled();

    fireEvent.keyDown(player, { key: "ArrowRight" });
    expect(video.currentTime).toBe(5);

    fireEvent.keyDown(player, { key: "m" });
    expect(video.muted).toBe(true);

    fireEvent.keyDown(player, { key: "f" });
    expect(HTMLElement.prototype.requestFullscreen).toHaveBeenCalled();
  });

  it("cambia la velocidad desde los ajustes", () => {
    renderPlayer();
    const video = videoElement();

    fireEvent.click(
      screen.getByRole("button", { name: "Ajustes del reproductor" }),
    );
    fireEvent.click(screen.getByRole("button", { name: "1.5×" }));

    expect(video.playbackRate).toBe(1.5);
  });

  it("muestra el error y el enlace externo si el vídeo falla", () => {
    renderPlayer();

    fireEvent.error(videoElement());

    expect(
      screen.getByText(/No se pudo reproducir el vídeo/),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Abrir el vídeo original" }),
    ).toHaveAttribute(
      "href",
      "https://www.instagram.com/reel/Cx3fO5WoWo5/",
    );
  });
});
