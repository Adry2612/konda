"use client";

import { type ChangeEvent, type KeyboardEvent, useEffect, useRef, useState } from "react";
import type { VideoPlayerResult } from "@/types/video-player";

export function useVideoPlayer(): VideoPlayerResult {
  const wrapperRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [playbackRate, setPlaybackRate] = useState(1);

  useEffect(() => {
    function handleFullscreenChange() {
      setFullscreen(document.fullscreenElement === wrapperRef.current);
    }

    document.addEventListener("fullscreenchange", handleFullscreenChange);

    return () =>
      document.removeEventListener("fullscreenchange", handleFullscreenChange);
  }, []);

  function togglePlay() {
    const video = videoRef.current;

    if (!video || error) {
      return;
    }

    if (video.paused) {
      void video.play().catch(() => setError(true));
      return;
    }

    video.pause();
  }

  function toggleMute() {
    const video = videoRef.current;

    if (!video) {
      return;
    }

    video.muted = !video.muted;
    setMuted(video.muted);
  }

  async function toggleFullscreen() {
    const wrapper = wrapperRef.current;

    if (!wrapper) {
      return;
    }

    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      } else {
        await wrapper.requestFullscreen();
      }
    } catch {
      // Algunos navegadores móviles no permiten pantalla completa programática.
    }
  }

  function seekBy(delta: number) {
    const video = videoRef.current;

    if (!video || !Number.isFinite(video.duration)) {
      return;
    }

    video.currentTime = Math.min(
      Math.max(0, video.currentTime + delta),
      video.duration,
    );
  }

  function handleSeek(event: ChangeEvent<HTMLInputElement>) {
    const video = videoRef.current;
    const next = Number(event.target.value);

    if (!video || !Number.isFinite(next)) {
      return;
    }

    video.currentTime = next;
    setCurrentTime(next);
  }

  function changeSpeed(speed: number) {
    const video = videoRef.current;

    if (video) {
      video.playbackRate = speed;
    }

    setPlaybackRate(speed);
    setSettingsOpen(false);
  }

  function toggleSettings() {
    setSettingsOpen((value) => !value);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (
      event.target instanceof HTMLInputElement ||
      event.target instanceof HTMLButtonElement ||
      event.target instanceof HTMLAnchorElement
    ) {
      return;
    }

    switch (event.key) {
      case " ":
      case "Enter":
        event.preventDefault();
        togglePlay();
        break;
      case "ArrowLeft":
        event.preventDefault();
        seekBy(-5);
        break;
      case "ArrowRight":
        event.preventDefault();
        seekBy(5);
        break;
      case "m":
      case "M":
        event.preventDefault();
        toggleMute();
        break;
      case "f":
      case "F":
        event.preventDefault();
        void toggleFullscreen();
        break;
    }
  }

  const safeDuration =
    Number.isFinite(duration) && duration > 0 ? duration : 0;
  const progress =
    safeDuration > 0
      ? Math.min(100, Math.max(0, (currentTime / safeDuration) * 100))
      : 0;

  const controlsVisibility =
    playing && !settingsOpen
      ? "pointer-events-none opacity-0 transition-opacity duration-200 group-hover:pointer-events-auto group-hover:opacity-100 group-focus-within:pointer-events-auto group-focus-within:opacity-100"
      : "opacity-100 transition-opacity duration-200";

  return {
    state: {
      playing,
      muted,
      currentTime,
      duration,
      loading,
      error,
      fullscreen,
      settingsOpen,
      playbackRate,
      safeDuration,
      progress,
      controlsVisibility,
    },
    actions: {
      togglePlay,
      toggleMute,
      toggleFullscreen,
      toggleSettings,
      seekBy,
      handleSeek,
      changeSpeed,
      handleKeyDown,
    },
    handlers: {
      onCanPlay: () => setLoading(false),
      onDurationChange: (nextDuration) => setDuration(nextDuration),
      onEnded: () => {
        setPlaying(false);
        setCurrentTime(safeDuration);
      },
      onError: () => {
        setError(true);
        setLoading(false);
      },
      onLoadedMetadata: (nextDuration) => {
        setDuration(nextDuration);
        setLoading(false);
      },
      onPause: () => setPlaying(false),
      onPlay: () => setPlaying(true),
      onPlaying: () => setLoading(false),
      onTimeUpdate: (nextTime) => setCurrentTime(nextTime),
      onWaiting: () => setLoading(true),
    },
    wrapperRef,
    videoRef,
  };
}
