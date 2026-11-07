import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { useVideoPlayer } from "@/hooks/media/use-video-player";

function attachVideo(paused = true): HTMLVideoElement {
  const video = document.createElement("video");
  let isPaused = paused;

  Object.defineProperty(video, "paused", {
    configurable: true,
    get: () => isPaused,
  });
  Object.defineProperty(video, "duration", {
    configurable: true,
    value: 30,
  });
  Object.defineProperty(video, "currentTime", {
    configurable: true,
    value: 0,
    writable: true,
  });

  vi.spyOn(video, "play").mockImplementation(() => {
    isPaused = false;
    return Promise.resolve();
  });
  vi.spyOn(video, "pause").mockImplementation(() => {
    isPaused = true;
  });

  return video;
}

describe("useVideoPlayer", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("reproduce y pausa el vídeo", () => {
    const { result } = renderHook(() => useVideoPlayer());
    const video = attachVideo(true);
    result.current.videoRef.current = video;

    act(() => result.current.actions.togglePlay());
    expect(video.play).toHaveBeenCalledTimes(1);

    act(() => result.current.handlers.onPlay());
    expect(result.current.state.playing).toBe(true);

    act(() => result.current.actions.togglePlay());
    expect(video.pause).toHaveBeenCalledTimes(1);

    act(() => result.current.handlers.onPause());
    expect(result.current.state.playing).toBe(false);
  });

  it("cambia la velocidad de reproducción", () => {
    const { result } = renderHook(() => useVideoPlayer());
    const video = attachVideo();
    result.current.videoRef.current = video;

    act(() => result.current.actions.changeSpeed(1.5));

    expect(video.playbackRate).toBe(1.5);
    expect(result.current.state.playbackRate).toBe(1.5);
    expect(result.current.state.settingsOpen).toBe(false);
  });

  it("silencia y recupera el sonido", () => {
    const { result } = renderHook(() => useVideoPlayer());
    const video = attachVideo();
    result.current.videoRef.current = video;

    act(() => result.current.actions.toggleMute());
    expect(video.muted).toBe(true);
    expect(result.current.state.muted).toBe(true);

    act(() => result.current.actions.toggleMute());
    expect(video.muted).toBe(false);
  });

  it("sale de pantalla completa cuando está activa", async () => {
    const { result } = renderHook(() => useVideoPlayer());
    const wrapper = document.createElement("div");
    result.current.wrapperRef.current = wrapper;

    const exitFullscreen = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(document, "exitFullscreen", {
      configurable: true,
      value: exitFullscreen,
    });
    Object.defineProperty(document, "fullscreenElement", {
      configurable: true,
      value: wrapper,
    });

    await act(async () => {
      await result.current.actions.toggleFullscreen();
    });

    expect(exitFullscreen).toHaveBeenCalledTimes(1);
  });

  it("calcula el progreso y limita la búsqueda a la duración", () => {
    const { result } = renderHook(() => useVideoPlayer());
    const video = attachVideo();
    result.current.videoRef.current = video;

    act(() => result.current.handlers.onLoadedMetadata(30));
    act(() => result.current.handlers.onTimeUpdate(15));

    expect(result.current.state.progress).toBe(50);

    act(() => result.current.actions.seekBy(100));
    expect(video.currentTime).toBe(30);
  });
});
